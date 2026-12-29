import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { Toaster } from '@/components/ui/toaster';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { TestProviders } from '@/test/render-with-i18n';
import { ReflectionOverview } from '.';

const fetchMock = vi.fn<typeof fetch>();
type Handler = (url: URL) => Response | Promise<Response>;
let handler: Handler;
let client: QueryClient;

/** The Monday and Sunday `n` weeks before 2026-11-23. */
function week(n: number, extra: object = {}) {
  const day = (offset: number) =>
    new Date(Date.UTC(2026, 10, 23 - 7 * n + offset)).toISOString().slice(0, 10);
  return {
    weekStart: day(0),
    weekEnd: day(6),
    timeZone: 'Europe/Kyiv',
    status: 'pending',
    finalizedAt: null,
    ...extra,
  };
}
/** 23:30 UTC on Nov 30 is Dec 1 in Kyiv. */
const finalized = (n: number) =>
  week(n, { status: 'finalized', finalizedAt: '2026-11-30T23:30:00.000Z' });
const pageOf = (items: object[], nextCursor: string | null = null) =>
  new Response(JSON.stringify({ items, nextCursor, firstWeekEnd: '2026-12-06' }), { status: 200 });
const failure = (status = 500, code = 'unexpected') =>
  new Response(JSON.stringify({ code }), { status });
const TWO_PAGES: Handler = (url) =>
  url.searchParams.get('cursor') === 'C1' ? pageOf([week(2)]) : pageOf([week(0), week(1)], 'C1');
const cursors = () =>
  fetchMock.mock.calls.map(([input]) =>
    new URL(String(input), 'http://x').searchParams.get('cursor'),
  );
function deferred() {
  const { promise, resolve } = Promise.withResolvers<Response>();
  return { promise, answer: (response: Response) => act(async () => resolve(response)) };
}

function renderOverview(locale: 'en' | 'uk' = 'en') {
  return render(
    <QueryClientProvider client={client}>
      <TestProviders locale={locale}>
        <h1 id={PAGE_TITLE_ID} tabIndex={-1}>
          {locale === 'en' ? 'Weekly Reflection' : 'Тижнева рефлексія'}
        </h1>
        <button type="button">Elsewhere</button>
        <div data-testid="overview">
          <ReflectionOverview />
        </div>
        <Toaster />
      </TestProviders>
    </QueryClientProvider>,
  );
}
const overview = () => within(screen.getByTestId('overview'));
const dataRows = () => screen.getAllByRole('row').slice(1);
const rowAt = (index: number) => within(dataRows()[index] as HTMLElement);
const button = (name: RegExp) => screen.getByRole('button', { name });
const title = () => screen.getByRole('heading', { level: 1 });
/** A week's link: the loading table has none, so this waits for the rows. */
const shown = async () => (await screen.findAllByRole('link', { name: /2026/ }))[0];
const noToast = () => expect(document.querySelector('[data-sonner-toast]')).toBeNull();

const ANY_ORDER =
  'Weeks can be finalized in any order. A pending week does not block your current week.';
const ERROR_TITLE = "Couldn't load the weeks";

const original = window.location;
const replace = vi.fn();

beforeEach(() => {
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  handler = TWO_PAGES;
  fetchMock
    .mockReset()
    .mockImplementation(async (input) => handler(new URL(String(input), 'http://x')));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

describe('ReflectionOverview rows (AC-1)', () => {
  it.each([
    {
      locale: 'en' as const,
      table: 'Weekly Reflection',
      columns: ['Week', 'Status', 'Finalized'],
      links: ['Nov 23 – 29, 2026', 'Nov 16 – 22, 2026'],
      badges: ['Pending Reflection', 'Finalized'],
      time: 'Dec 1, 2026, 1:30 AM',
      none: 'Not finalized',
    },
    {
      locale: 'uk' as const,
      table: 'Тижнева рефлексія',
      columns: ['Тиждень', 'Статус', 'Фіналізовано'],
      links: ['23–29 лист. 2026 р.', '16–22 лист. 2026 р.'],
      badges: ['Очікує рефлексії', 'Фіналізовано'],
      time: '1 груд. 2026 р., 01:30',
      none: 'Не фіналізовано',
    },
  ])('shows the weeks as the api gives them in $locale (AC-1)', async (expected) => {
    handler = () => pageOf([week(0), finalized(1)]);
    renderOverview(expected.locale);

    await screen.findByRole('link', { name: expected.links[0] });
    const table = screen.getByRole('table', { name: expected.table });

    const headers = within(table).getAllByRole('columnheader');
    expect(headers.map((header) => header.textContent)).toEqual(expected.columns);
    expect(dataRows()).toHaveLength(2);
    expected.links.forEach((name, index) => {
      const header = within(rowAt(index).getByRole('rowheader'));
      expect(header.getByRole('link', { name })).toBeInTheDocument();
    });
    const [pendingStatus, pendingTime] = rowAt(0).getAllByRole('cell');
    const [doneStatus, doneTime] = rowAt(1).getAllByRole('cell');
    expect(pendingStatus).toHaveTextContent(expected.badges[0] as string);
    expect(doneStatus).toHaveTextContent(expected.badges[1] as string);
    expect(within(pendingTime as HTMLElement).getByText(expected.none)).toBeInTheDocument();
    expect(within(pendingTime as HTMLElement).getByText('—')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(pendingTime?.querySelector('time')).toBeNull();
    expect(doneTime?.querySelector('time')).toHaveAttribute('datetime', '2026-11-30T23:30:00.000Z');
    expect(doneTime).toHaveTextContent(expected.time);
  });

  it('takes the badge from status, not from finalizedAt (AC-1)', async () => {
    handler = () => pageOf([week(0, { finalizedAt: '2026-11-30T23:30:00.000Z' })]);
    renderOverview();

    await shown();

    const [status] = rowAt(0).getAllByRole('cell');
    expect(status).toHaveTextContent('Pending Reflection');
  });
});

describe('ReflectionOverview Load more (AC-2)', () => {
  it('appends the next page, asked with nextCursor, then drops Load more (AC-2)', async () => {
    renderOverview();
    const user = userEvent.setup();
    await shown();

    await user.click(button(/Load more/));

    await waitFor(() => expect(dataRows()).toHaveLength(3));
    expect(cursors()).toEqual([null, 'C1']);
    expect(screen.queryByRole('button', { name: /Load more/ })).toBeNull();
  });

  it('sends one request for two presses during a slow read (AC-2)', async () => {
    const next = deferred();
    handler = (url) => (url.searchParams.has('cursor') ? next.promise : TWO_PAGES(url));
    renderOverview();
    const user = userEvent.setup();
    await shown();

    await user.click(button(/Load more/));
    await user.click(button(/Load more/));

    expect(cursors()).toEqual([null, 'C1']);
    expect(button(/Load more/)).toHaveAttribute('aria-busy', 'true');
    expect(dataRows()).toHaveLength(2);
    await next.answer(pageOf([week(2)]));
    await waitFor(() => expect(dataRows()).toHaveLength(3));
  });

  it('keeps the rows with one alert and repeats the cursor on Try again (AC-2)', async () => {
    let fail = true;
    handler = (url) => (url.searchParams.has('cursor') && fail ? failure() : TWO_PAGES(url));
    renderOverview();
    const user = userEvent.setup();
    await shown();

    await user.click(button(/Load more/));

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't load more weeks.");
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(dataRows()).toHaveLength(2);
    fail = false;
    await user.click(button(/Try again/));
    await waitFor(() => expect(dataRows()).toHaveLength(3));
    expect(cursors()).toEqual([null, 'C1', 'C1']);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('ReflectionOverview in the first week (AC-3)', () => {
  it.each([
    [
      'en' as const,
      'No week to reflect on yet',
      'Your first week ends on Dec 6, 2026. Its reflection will appear here after that.',
    ],
    [
      'uk' as const,
      'Ще немає тижня для рефлексії',
      'Ваш перший тиждень завершується 6 груд. 2026 р., після чого тут зʼявиться його рефлексія.',
    ],
  ])('says in %s when the first week ends, with no action (AC-3)', async (locale, head, text) => {
    handler = () => pageOf([]);
    renderOverview(locale);

    expect(await screen.findByRole('heading', { level: 2, name: head })).toBeInTheDocument();
    expect(overview().getByText(text)).toBeInTheDocument();
    expect(overview().queryByRole('table')).toBeNull();
    expect(overview().queryByRole('link')).toBeNull();
    expect(overview().queryByRole('button')).toBeNull();
    expect(overview().queryByText(/any order|будь-якому порядку/)).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('ReflectionOverview line and links (AC-4)', () => {
  it.each([
    ['one pending row', [week(0)]],
    ['finalized rows only', [finalized(0), finalized(1)]],
  ])('says the weeks take any order with %s (AC-4)', async (_name, items) => {
    handler = () => pageOf(items);
    renderOverview();

    expect(await screen.findByText(ANY_ORDER)).toBeInTheDocument();
  });

  it('links every week to its own Monday, whatever the status before it (AC-4)', async () => {
    handler = () => pageOf([week(0), finalized(1), week(2)]);
    renderOverview();

    await shown();

    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/en/reflection?week=2026-11-23',
      '/en/reflection?week=2026-11-16',
      '/en/reflection?week=2026-11-09',
    ]);
  });
});

describe('ReflectionOverview loading (AC-5)', () => {
  it('shows four skeleton rows and a "Loading…" status, with no line or link (AC-5)', async () => {
    const first = deferred();
    handler = () => first.promise;
    const { container } = renderOverview();

    expect(await overview().findByRole('status')).toHaveTextContent('Loading…');
    expect(container.querySelectorAll('.data-table-skeleton-row')).toHaveLength(4);
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByText(ANY_ORDER)).toBeNull();
    await first.answer(pageOf([week(0)]));
    expect(await screen.findByRole('link', { name: 'Nov 23 – 29, 2026' })).toBeInTheDocument();
    expect(container.querySelector('.data-table-skeleton-row')).toBeNull();
  });
});

describe('ReflectionOverview load error (AC-5)', () => {
  it.each([
    ['en' as const, ERROR_TITLE, 'Check your connection and try again.', 'Try again'],
    [
      'uk' as const,
      'Не вдалося завантажити тижні',
      'Перевірте зʼєднання та спробуйте ще раз.',
      'Спробувати ще раз',
    ],
  ])(
    'shows the error block in %s, with no toast or line (AC-5)',
    async (locale, head, text, retry) => {
      handler = () => failure();
      renderOverview(locale);

      expect(await screen.findByRole('heading', { level: 2, name: head })).toBeInTheDocument();
      expect(screen.getByText(text)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: retry })).toBeInTheDocument();
      expect(overview().queryByRole('table')).toBeNull();
      expect(overview().queryByText(/any order|будь-якому порядку/)).toBeNull();
      noToast();
    },
  );

  it('reads once per press, keeps the block after a second failure, then shows rows (AC-5)', async () => {
    handler = () => failure();
    renderOverview();
    const user = userEvent.setup();
    await screen.findByText(ERROR_TITLE);
    const second = deferred();
    handler = () => second.promise;

    await user.click(button(/Try again/));
    await user.click(button(/Try again/));

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(button(/Try again/)).toHaveAttribute('aria-busy', 'true');
    await second.answer(failure());
    await waitFor(() => expect(button(/Try again/)).not.toHaveAttribute('aria-busy'));
    expect(screen.getByText(ERROR_TITLE)).toBeInTheDocument();

    handler = TWO_PAGES;
    await user.click(button(/Try again/));
    expect(await shown()).toBeInTheDocument();
    expect(screen.queryByText(ERROR_TITLE)).toBeNull();
  });

  it('replaces cached rows when the read of a second opening fails (AC-5)', async () => {
    const opened = renderOverview();
    await shown();
    opened.unmount();
    handler = () => failure();
    renderOverview();

    expect(await screen.findByText(ERROR_TITLE)).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText(ANY_ORDER)).toBeNull();

    handler = TWO_PAGES;
    await userEvent.setup().click(button(/Try again/));
    expect(await shown()).toBeInTheDocument();
  });
});

describe('ReflectionOverview focus of Try again (AC-7)', () => {
  async function pressRetry() {
    handler = () => failure();
    renderOverview();
    const user = userEvent.setup();
    await screen.findByText(ERROR_TITLE);
    const next = deferred();
    handler = () => next.promise;
    await user.click(button(/Try again/));
    return next;
  }

  it('stays on the button while pending and after a failure (AC-7)', async () => {
    const next = await pressRetry();

    expect(button(/Try again/)).toHaveFocus();
    await next.answer(failure());
    await waitFor(() => expect(button(/Try again/)).not.toHaveAttribute('aria-busy'));
    expect(button(/Try again/)).toHaveFocus();
  });

  it.each([
    ['rows', [week(0)]],
    ['the empty state', []],
  ])('goes to the page title when %s replace the block (AC-7)', async (_name, items) => {
    const next = await pressRetry();

    await next.answer(pageOf(items));

    await waitFor(() => expect(title()).toHaveFocus());
  });

  it('is not moved when it was elsewhere (AC-7)', async () => {
    const next = await pressRetry();
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
    act(() => elsewhere.focus());

    await next.answer(pageOf([week(0)]));

    await shown();
    expect(elsewhere).toHaveFocus();
  });
});

describe('ReflectionOverview ended session (AC-6)', () => {
  const CLEAR = '/api/session/clear?locale=en&returnTo=%2Fen%2Freflection';

  beforeEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { pathname: '/en/reflection', search: '', replace },
    });
    replace.mockReset();
  });

  it('leaves through the clear route on the first page, with no error (AC-6)', async () => {
    handler = () => failure(401, 'session_expired');
    renderOverview();

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(CLEAR));

    expect(screen.queryByText(ERROR_TITLE)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(overview().getByRole('status')).toHaveTextContent('Loading…');
  });

  it('leaves through the clear route on the next page and keeps the rows (AC-6)', async () => {
    handler = (url) =>
      url.searchParams.has('cursor') ? failure(401, 'session_expired') : TWO_PAGES(url);
    renderOverview();
    await shown();

    await userEvent.setup().click(button(/Load more/));

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(CLEAR));
    expect(dataRows()).toHaveLength(2);
    expect(screen.queryByText(ERROR_TITLE)).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
