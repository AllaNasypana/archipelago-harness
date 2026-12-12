import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { TestProviders } from '@/test/render-with-i18n';
import { GoalProgressHistory } from './goal-progress-history';

const fetchMock = vi.fn<typeof fetch>();
type Handler = (url: URL) => Response | Promise<Response>;
let handler: Handler;
let client: QueryClient;

const event = (n: number, extra: object = {}) => ({
  id: `e-${n}`,
  previousProgress: 65,
  newProgress: 72,
  note: `Note ${n}`,
  occurredAt: `2026-11-27T16:${String(60 - n).padStart(2, '0')}:00.000Z`,
  timeZone: 'Europe/Kyiv',
  finalized: false,
  ...extra,
});
const pageOf = (events: object[], nextCursor: string | null, totalCount: number) =>
  new Response(JSON.stringify({ items: events, nextCursor, totalCount }), { status: 200 });
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => event(from + i));
const status = (code: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status: code });
const FOURTEEN: Handler = (url) =>
  url.searchParams.get('cursor') === 'C1'
    ? pageOf(range(11, 14), null, 14)
    : pageOf(range(1, 10), 'C1', 14);
function deferred() {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function renderCard(locale: 'en' | 'uk' = 'en') {
  return render(
    <QueryClientProvider client={client}>
      <TestProviders locale={locale}>
        <GoalProgressHistory goalId="g-1" />
      </TestProviders>
    </QueryClientProvider>,
  );
}
const region = (name = 'Progress History') => screen.findByRole('region', { name });
const dataRows = () => screen.getAllByRole('row').slice(1);

const original = window.location;
const replace = vi.fn();

beforeEach(() => {
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  handler = FOURTEEN;
  fetchMock
    .mockReset()
    .mockImplementation(async (input) => handler(new URL(String(input), 'http://x')));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

describe('GoalProgressHistory card (US-05-04-web AC-1)', () => {
  it('is a section named by its h2 with a table named by the same heading (AC-1)', async () => {
    renderCard();

    const card = within(await region());
    expect(card.getByRole('heading', { level: 2, name: 'Progress History' })).toBeInTheDocument();
    expect(await card.findByRole('table', { name: 'Progress History' })).toBeInTheDocument();
    expect(card.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Date and time',
      'Progress',
      'Change',
      'Note',
    ]);
  });

  it('shows the Events newest first, as the api sent them, with no row action (AC-1)', async () => {
    handler = () => pageOf([event(3, { newProgress: 90 }), event(2), event(1)], null, 3);
    renderCard();

    await screen.findByRole('table');

    expect(dataRows()).toHaveLength(3);
    expect(within(dataRows()[0] as HTMLElement).getAllByText('90%').length).toBeGreaterThan(0);
    const table = screen.getByRole('table');
    expect(within(table).queryAllByRole('link')).toHaveLength(0);
    expect(within(table).queryAllByRole('button')).toHaveLength(0);
  });

  it('shows the date and time in the Event zone, the progress, the signed change and the Note (AC-1)', async () => {
    handler = () =>
      pageOf(
        [
          {
            ...event(1),
            occurredAt: '2026-11-27T16:42:00.000Z',
            previousProgress: 72,
            newProgress: 67,
          },
        ],
        null,
        1,
      );
    renderCard();

    const row = dataRows;
    await screen.findByRole('table');
    const header = within(row()[0] as HTMLElement).getByRole('rowheader');
    expect(header.querySelector('time')).toHaveAttribute('datetime', '2026-11-27T16:42:00.000Z');
    expect(header).toHaveTextContent('Nov 27, 2026, 6:42 PM');
    expect(within(row()[0] as HTMLElement).getAllByText('-5%')).toHaveLength(2);
    expect(within(row()[0] as HTMLElement).getAllByText('Note 1')).toHaveLength(2);
  });

  it('shows the dash, hidden from readers, for an Event with no Note (AC-1)', async () => {
    handler = () => pageOf([event(1, { note: null })], null, 1);
    renderCard();

    await screen.findByRole('table');

    expect(screen.getByText('—')).toHaveAttribute('aria-hidden', 'true');
  });

  it('is the same card for every state: no Update Progress action (AC-1)', async () => {
    renderCard();

    const card = within(await region());
    await card.findByRole('table');
    expect(card.queryByRole('link')).toBeNull();
    expect(card.getAllByRole('button').map((b) => b.textContent)).toEqual(['Load more']);
  });
});

describe('GoalProgressHistory count and Load more (US-05-04-web AC-2)', () => {
  it('shows 10 rows and "Showing 10 of 14" in a polite status of the heading row (AC-2)', async () => {
    renderCard();

    await screen.findByRole('table');

    expect(dataRows()).toHaveLength(10);
    const count = screen.getByRole('status');
    expect(count).toHaveTextContent('Showing 10 of 14');
    expect(count.closest('section')?.querySelector('h2')?.parentElement).toBe(count.parentElement);
  });

  it('adds rows 11-14, reads "Showing 14 of 14" in the same status, and removes Load more (AC-2)', async () => {
    renderCard();
    const user = userEvent.setup();
    await screen.findByRole('table');
    const count = screen.getByRole('status');

    await user.click(screen.getByRole('button', { name: 'Load more' }));

    await waitFor(() => expect(dataRows()).toHaveLength(14));
    expect(screen.getByRole('status')).toBe(count);
    expect(count).toHaveTextContent('Showing 14 of 14');
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
  });

  it('shows "Showing 3 of 3" and no Load more for 3 Events (AC-2)', async () => {
    handler = () => pageOf(range(1, 3), null, 3);
    renderCard();

    await screen.findByRole('table');

    expect(screen.getByRole('status')).toHaveTextContent('Showing 3 of 3');
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
  });

  it('shows a pending Load more while the next page loads, with the rows and count kept (AC-2)', async () => {
    const next = deferred();
    handler = (url) => (url.searchParams.get('cursor') === 'C1' ? next.promise : FOURTEEN(url));
    renderCard();
    const user = userEvent.setup();
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: 'Load more' }));

    expect(screen.getByRole('button', { name: /Load more/ })).toHaveAttribute('aria-busy', 'true');
    expect(dataRows()).toHaveLength(10);
    expect(screen.getByRole('status')).toHaveTextContent('Showing 10 of 14');
    await act(async () => next.resolve(pageOf(range(11, 14), null, 14)));
    await waitFor(() => expect(dataRows()).toHaveLength(14));
  });

  it('shows the failure line and Try again when Load more fails, keeping rows and count (AC-2)', async () => {
    let fail = true;
    handler = (url) =>
      url.searchParams.get('cursor') === 'C1' && fail ? status(500) : FOURTEEN(url);
    renderCard();
    const user = userEvent.setup();
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: 'Load more' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't load more progress updates.",
    );
    expect(dataRows()).toHaveLength(10);
    expect(screen.getByRole('status')).toHaveTextContent('Showing 10 of 14');
    fail = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(dataRows()).toHaveLength(14));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('moves the focus to the row header of row 11 when it was on Load more and the last page arrives (AC-2, C1)', async () => {
    renderCard();
    const user = userEvent.setup();
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: 'Load more' }));

    await waitFor(() => expect(dataRows()).toHaveLength(14));
    const headers = screen.getAllByRole('rowheader');
    await waitFor(() => expect(headers[10]).toHaveFocus());
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
  });

  it('leaves the focus alone when it was not on Load more (AC-2)', async () => {
    const next = deferred();
    handler = (url) => (url.searchParams.get('cursor') === 'C1' ? next.promise : FOURTEEN(url));
    renderCard();
    const user = userEvent.setup();
    await screen.findByRole('table');
    await user.click(screen.getByRole('button', { name: 'Load more' }));
    act(() => document.body.focus());
    const outside = document.createElement('button');
    document.body.append(outside);
    act(() => outside.focus());

    await act(async () => next.resolve(pageOf(range(11, 14), null, 14)));

    await waitFor(() => expect(dataRows()).toHaveLength(14));
    expect(outside).toHaveFocus();
    outside.remove();
  });
});

describe('GoalProgressHistory Finalized badge (US-05-04-web AC-3)', () => {
  it('badges only the Events of a finalized week, and labels no whole history (AC-3)', async () => {
    handler = () =>
      pageOf([event(3, { finalized: true }), event(2), event(1, { finalized: true })], null, 3);
    renderCard();

    await screen.findByRole('table');

    const headers = screen.getAllByRole('rowheader');
    expect(within(headers[0] as HTMLElement).getByText('Finalized')).toBeInTheDocument();
    expect(within(headers[1] as HTMLElement).queryByText('Finalized')).toBeNull();
    expect(within(headers[2] as HTMLElement).getByText('Finalized')).toBeInTheDocument();
    expect(screen.getAllByText('Finalized')).toHaveLength(2);
  });

  it('shows no badge when no Event is finalized (AC-3)', async () => {
    renderCard();

    await screen.findByRole('table');

    expect(screen.queryByText('Finalized')).toBeNull();
  });
});

describe('GoalProgressHistory loading, empty and error (US-05-04-web AC-4)', () => {
  it('shows skeleton rows and a polite "Loading…" status, with no count, while page 1 loads (AC-4)', async () => {
    const first = deferred();
    handler = () => first.promise;
    const { container } = renderCard();

    const card = within(await region());
    expect(container.querySelectorAll('.data-table-skeleton-row')).toHaveLength(3);
    expect(card.getByRole('status')).toHaveTextContent('Loading…');
    expect(card.queryByText(/Showing/)).toBeNull();
    await act(async () => first.resolve(pageOf(range(1, 2), null, 2)));
    await screen.findByText('Showing 2 of 2');
  });

  it('shows the empty state with its text, no action and no count, for a Goal with no Event (AC-4)', async () => {
    handler = () => pageOf([], null, 0);
    renderCard();

    const card = within(await region());
    expect(await card.findByText('No progress updates yet')).toBeInTheDocument();
    expect(
      card.getByText(
        'Each time you update the progress of this goal, the change is recorded here.',
      ),
    ).toBeInTheDocument();
    expect(card.queryByRole('button')).toBeNull();
    expect(card.queryByRole('link')).toBeNull();
    expect(card.queryByRole('status')).toBeNull();
    expect(card.queryByRole('table')).toBeNull();
    expect(card.getAllByRole('heading')).toHaveLength(1);
  });

  it('shows the inline Error with Try again when page 1 fails, once, with no automatic retry (AC-4, D-03-42)', async () => {
    handler = () => status(500, { code: 'unexpected' });
    renderCard();

    const card = within(await region());
    expect(await card.findByText("Couldn't load the progress history")).toBeInTheDocument();
    expect(card.getByText('Check your connection and try again.')).toBeInTheDocument();
    expect(card.queryByRole('status')).toBeNull();
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('repeats the read on Try again and then shows the rows (AC-4)', async () => {
    let fail = true;
    handler = (url) => (fail ? status(500) : FOURTEEN(url));
    renderCard();
    const user = userEvent.setup();
    await screen.findByText("Couldn't load the progress history");
    fail = false;

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    await screen.findByRole('table');
    expect(screen.queryByText("Couldn't load the progress history")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('shows the Error for a malformed 200 page (AC-4)', async () => {
    handler = () =>
      new Response(JSON.stringify({ items: [{}], nextCursor: null }), { status: 200 });
    renderCard();

    expect(await screen.findByText("Couldn't load the progress history")).toBeInTheDocument();
  });
});

describe('GoalProgressHistory ended session (US-05-04-web AC-5, D-03-41)', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { pathname: '/en/goals/g-1', search: '', replace },
    });
    replace.mockReset();
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'replaces the page for a %s and shows no Error, no empty state, no table (AC-5)',
    async (code) => {
      handler = () => status(401, { code });
      renderCard();

      await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));

      const card = within(await region());
      expect(card.queryByText("Couldn't load the progress history")).toBeNull();
      expect(card.queryByText('No progress updates yet')).toBeNull();
      expect(card.queryByRole('table')).toBeNull();
      expect(card.queryByRole('alert')).toBeNull();
    },
  );
});

describe('GoalProgressHistory in uk (US-05-04-web AC-6)', () => {
  it('words the card, the columns, the count, the badge and the date in uk (AC-6)', async () => {
    handler = () =>
      pageOf([event(1, { finalized: true, occurredAt: '2026-11-27T16:42:00.000Z' })], null, 1);
    renderCard('uk');

    const card = within(await region('Історія прогресу'));
    await card.findByRole('table', { name: 'Історія прогресу' });
    expect(card.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Дата й час',
      'Прогрес',
      'Зміна',
      'Нотатка',
    ]);
    expect(card.getByRole('status')).toHaveTextContent('Показано 1 з 1');
    expect(card.getByText('Фіналізовано')).toBeInTheDocument();
    expect(card.getByRole('rowheader')).toHaveTextContent('27 лист. 2026 р., 18:42');
  });

  it('words the empty, error and Load more states in uk (AC-6)', async () => {
    handler = () => pageOf([], null, 0);
    renderCard('uk');
    expect(await screen.findByText('Оновлень прогресу ще немає')).toBeInTheDocument();
  });

  it('words the Error in uk (AC-6)', async () => {
    handler = () => status(500);
    renderCard('uk');

    expect(await screen.findByText('Не вдалося завантажити історію прогресу')).toBeInTheDocument();
    expect(screen.getByText('Перевірте зʼєднання та спробуйте ще раз.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Спробувати ще раз' })).toBeInTheDocument();
  });

  it('words the Load more failure in uk (AC-6)', async () => {
    handler = (url) => (url.searchParams.get('cursor') === 'C1' ? status(500) : FOURTEEN(url));
    renderCard('uk');
    const user = userEvent.setup();
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: 'Завантажити ще' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Не вдалося завантажити більше оновлень прогресу.',
    );
  });
});

describe('GoalProgressHistory empty action (US-05-02-web AC-1)', () => {
  const action = <button type="button">Add the first</button>;
  const renderWithAction = () =>
    render(
      <QueryClientProvider client={client}>
        <TestProviders>
          <GoalProgressHistory goalId="g-1" emptyAction={action} />
        </TestProviders>
      </QueryClientProvider>,
    );

  it('shows the empty action inside the empty state block when the Goal has no Event', async () => {
    handler = () => pageOf([], null, 0);
    renderWithAction();

    const card = within(await region());
    expect(await card.findByText('No progress updates yet')).toBeInTheDocument();
    expect(card.getByRole('button', { name: 'Add the first' })).toBeVisible();
  });

  it('shows no empty action while loading, on a load error or beside rows', async () => {
    handler = () => pageOf([], null, 0);
    const empty = renderWithAction();
    expect(
      await within(await region()).findByRole('button', { name: 'Add the first' }),
    ).toBeVisible();
    empty.unmount();
    client.clear();

    const first = deferred();
    handler = () => first.promise;
    const loading = renderWithAction();
    expect(within(await region()).queryByRole('button', { name: 'Add the first' })).toBeNull();
    await act(async () => first.resolve(status(500, { code: 'unexpected' })));
    expect(await screen.findByText("Couldn't load the progress history")).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add the first' })).toBeNull();
    loading.unmount();
    client.clear();

    handler = () => pageOf(range(1, 2), null, 2);
    renderWithAction();
    await screen.findByText('Showing 2 of 2');
    expect(screen.queryByRole('button', { name: 'Add the first' })).toBeNull();
  });
});
