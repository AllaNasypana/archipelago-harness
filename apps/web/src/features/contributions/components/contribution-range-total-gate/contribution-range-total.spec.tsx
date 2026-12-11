import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { formatDuration, type Locale } from '@/features/i18n';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { TestProviders } from '@/test/render-with-i18n';
import { CONTRIBUTIONS_QUERY_KEY } from '../../constants';
import { ContributionRangeTotal } from './contribution-range-total';

let search = '';
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(search),
}));

const fetchMock = vi.fn<typeof fetch>();
type Handler = (url: URL) => Response | Promise<Response>;
let handler: Handler;
let client: QueryClient;
let locale: Locale;

const WEEK = { today: '2026-11-25', weekStart: '2026-11-23', weekEnd: '2026-11-29' };
const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const GOAL = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const total = (totalMinutes: number, count = 1) =>
  new Response(JSON.stringify({ totalMinutes, count }), { status: 200 });
const status = (code: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status: code });
function deferred() {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
const plain = (text: string | null) => (text ?? '').replace(/\s/g, ' ');
const sentParams = (call = 0) =>
  Object.fromEntries(new URL((fetchMock.mock.calls[call] as [string])[0], 'http://x').searchParams);
const line = () => document.querySelector('p');
const lineText = () => plain(line()?.textContent ?? '');
const busy = () => document.querySelector('[aria-busy="true"]');
const refresh = () =>
  act(async () => {
    void client.invalidateQueries({ queryKey: CONTRIBUTIONS_QUERY_KEY });
  });

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <TestProviders locale={locale}>{children}</TestProviders>
    </QueryClientProvider>
  );
}
const renderLine = () => render(<ContributionRangeTotal week={WEEK} />, { wrapper: Wrapper });

const original = window.location;
const replace = vi.fn();

beforeEach(() => {
  search = '';
  locale = 'en';
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  handler = () => total(150, 3);
  fetchMock
    .mockReset()
    .mockImplementation(async (input) => handler(new URL(String(input), 'http://x')));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

describe('ContributionRangeTotal week and total (US-04-06-web AC-1)', () => {
  it.each([
    ['en', 'This week · Nov 23 – 29, 2026'],
    ['uk', 'Цей тиждень · 23–29 лист. 2026 р.'],
  ] as const)(
    'shows the api week and the total of every matching row for %s (AC-1)',
    async (loc, range) => {
      locale = loc;
      handler = () => total(750, 40);

      renderLine();

      await waitFor(() => expect(lineText()).toContain(formatDuration(loc, 750)));
      expect(lineText()).toContain(range);
      expect(lineText()).toContain(loc === 'en' ? 'Total:' : 'Разом:');
      expect(sentParams()).toEqual({});
    },
  );

  it('keys the total read under the Contributions prefix with the parsed filters, outside the list (AC-1, AC-4)', async () => {
    renderLine();

    await waitFor(() => expect(lineText()).toContain('2 h 30 min'));
    expect(
      client
        .getQueryCache()
        .getAll()
        .map((query) => query.queryKey),
    ).toEqual([['contributions', 'total', {}]]);
  });

  it('keeps "This week" with a Project and a Goal filter and sends them (AC-1, AC-2)', async () => {
    search = `projectId=${ID}&goalId=${GOAL}`;

    renderLine();

    await waitFor(() => expect(lineText()).toContain('2 h 30 min'));
    expect(lineText()).toContain('This week · Nov 23 – 29, 2026');
    expect(sentParams()).toEqual({ projectId: ID, goalId: GOAL });
  });

  it.each([
    ['en', 'Nov 23 – 29, 2026'],
    ['uk', '23–29 лист. 2026 р.'],
  ] as const)('shows the range alone when no row matches, for %s (AC-1)', async (loc, range) => {
    locale = loc;
    handler = () => total(0, 0);

    renderLine();

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(lineText()).toContain(range));
    expect(lineText()).not.toMatch(/Total|Разом|0 min|0 хв|unavailable|недоступний/);
    expect(busy()).toBeNull();
  });
});

describe('ContributionRangeTotal range of the URL (US-04-06-web AC-2)', () => {
  it.each([
    ['en', 'to=2026-11-28', 'Up to Nov 28, 2026'],
    ['uk', 'to=2026-11-28', 'До 28 лист. 2026 р.'],
    ['en', 'from=2026-11-09', 'From Nov 9, 2026'],
    ['uk', 'from=2026-11-09', 'З 9 лист. 2026 р.'],
    ['en', 'from=2026-11-09&to=2026-11-28', 'Nov 9 – 28, 2026'],
    ['uk', 'from=2026-11-09&to=2026-11-28', '9–28 лист. 2026 р.'],
    ['en', 'from=2026-11-28&to=2026-11-28', 'Nov 28, 2026'],
    ['uk', 'from=2026-11-28&to=2026-11-28', '28 лист. 2026 р.'],
  ] as const)('with %s ?%s names "%s", never "This week" (AC-2)', async (loc, query, range) => {
    locale = loc;
    search = query;

    renderLine();

    await waitFor(() => expect(lineText()).toContain(formatDuration(loc, 150)));
    expect(lineText()).toContain(range);
    expect(lineText()).not.toContain('This week');
    expect(lineText()).not.toContain('Цей тиждень');
    expect(lineText()).not.toContain('Nov 23');
  });

  it('sends exactly the parsed filters: malformed, repeated and unknown keys are dropped (AC-2)', async () => {
    search = `from=2026-02-30&to=2026-11-28&projectId=abc&goalId=${GOAL}&goalId=${GOAL}&cursor=X&limit=5&excludeId=${ID}`;

    renderLine();

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentParams()).toEqual({ to: '2026-11-28' });
    await waitFor(() => expect(lineText()).toContain('Up to Nov 28, 2026'));
  });

  it('sends all four filters of the URL (AC-2)', async () => {
    search = `from=2026-11-09&to=2026-11-28&projectId=${ID}&goalId=${GOAL}`;

    renderLine();

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(sentParams()).toEqual({
      from: '2026-11-09',
      to: '2026-11-28',
      projectId: ID,
      goalId: GOAL,
    });
  });
});

describe('ContributionRangeTotal reversed range (US-04-06-web AC-3)', () => {
  it('renders no line and sends no request for a reversed URL (AC-3)', async () => {
    search = 'from=2026-11-28&to=2026-11-09';

    renderLine();

    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(line()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('drops the line when the URL becomes reversed and brings it back when ordered, without a new request for the reversed one (AC-3)', async () => {
    search = 'from=2026-11-09&to=2026-11-28';
    const { rerender } = renderLine();
    await waitFor(() => expect(lineText()).toContain('2 h 30 min'));

    search = 'from=2026-11-28&to=2026-11-09';
    rerender(<ContributionRangeTotal week={WEEK} />);

    await waitFor(() => expect(line()).toBeNull());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    search = 'from=2026-11-09&to=2026-11-28';
    rerender(<ContributionRangeTotal week={WEEK} />);
    await waitFor(() => expect(lineText()).toContain('Nov 9 – 28, 2026'));
  });

  it('keeps the last valid range and total while the URL does not change (AC-3)', async () => {
    search = 'from=2026-11-09&to=2026-11-28';
    const { rerender } = renderLine();
    await waitFor(() => expect(lineText()).toContain('2 h 30 min'));

    rerender(<ContributionRangeTotal week={WEEK} />);

    expect(lineText()).toContain('Nov 9 – 28, 2026');
    expect(lineText()).toContain('2 h 30 min');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('ContributionRangeTotal refresh (US-04-06-web AC-4)', () => {
  it('re-reads the total when the Contributions prefix is invalidated and shows the new one (AC-4)', async () => {
    let minutes = 150;
    handler = () => total(minutes, 3);
    renderLine();
    await waitFor(() => expect(lineText()).toContain('2 h 30 min'));

    minutes = 210;
    await refresh();

    await waitFor(() => expect(lineText()).toContain('3 h 30 min'));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('shows the range alone after a refresh that finds no row (AC-4, AC-1)', async () => {
    let next = total(150, 3);
    handler = () => next;
    renderLine();
    await waitFor(() => expect(lineText()).toContain('2 h 30 min'));

    next = total(0, 0);
    await refresh();

    await waitFor(() => expect(lineText()).not.toContain('Total:'));
    expect(lineText()).toContain('This week · Nov 23 – 29, 2026');
  });
});

describe('ContributionRangeTotal failure (US-04-06-web AC-5)', () => {
  const unavailable = { en: 'Total unavailable', uk: 'Загальний час недоступний' } as const;

  it.each([
    ['en', 'a 500', () => status(500, { code: 'unexpected' })],
    ['uk', 'a 500', () => status(500, { code: 'unexpected' })],
    ['en', 'a network error', () => Promise.reject(new TypeError('network'))],
    ['uk', 'an unreadable 200', () => new Response('<html>', { status: 200 })],
    ['en', 'a 200 with a text total', () => status(200, { totalMinutes: 'x', count: 1 })],
  ] as const)(
    'keeps the range and shows the muted notice for %s after %s, with no control, no retry (AC-5)',
    async (loc, _name, answer) => {
      locale = loc;
      handler = answer;

      renderLine();

      await waitFor(() => expect(lineText()).toContain(unavailable[loc]));
      expect(lineText()).toContain(loc === 'en' ? 'Nov 23 – 29, 2026' : '23–29 лист. 2026 р.');
      expect(screen.queryByRole('button')).toBeNull();
      expect(screen.queryByRole('link')).toBeNull();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.queryByRole('status')).toBeNull();
      expect(screen.getByText(unavailable[loc]).className).toContain('text-muted-foreground');
      await act(() => new Promise((done) => setTimeout(done, 50)));
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('keeps the notice during a refetch after an error (AC-5)', async () => {
    handler = () => status(500, { code: 'unexpected' });
    renderLine();
    await waitFor(() => expect(lineText()).toContain('Total unavailable'));
    const next = deferred();
    handler = () => next.promise;

    await refresh();

    expect(lineText()).toContain('Total unavailable');
    await act(async () => next.resolve(total(90, 2)));
    await waitFor(() => expect(lineText()).toContain('1 h 30 min'));
    expect(lineText()).not.toContain('Total unavailable');
  });

  it('shows the notice in place of an earlier total when a refetch fails (AC-5)', async () => {
    renderLine();
    await waitFor(() => expect(lineText()).toContain('2 h 30 min'));
    handler = () => status(503);

    await refresh();

    await waitFor(() => expect(lineText()).toContain('Total unavailable'));
    expect(lineText()).not.toContain('2 h 30 min');
    expect(lineText()).toContain('Nov 23 – 29, 2026');
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'replaces the page for a 401 %s and shows no notice (AC-5)',
    async (code) => {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { pathname: '/en/contributions', search: '', replace },
      });
      replace.mockReset();
      handler = () => status(401, { code });

      renderLine();

      await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
      expect(replace).toHaveBeenCalledWith(
        '/api/session/clear?locale=en&returnTo=%2Fen%2Fcontributions',
      );
      expect(lineText()).not.toContain('Total unavailable');
      expect(lineText()).not.toContain('Total:');
    },
  );

  it('keeps the earlier total, idle, when a refetch ends the session (AC-5)', async () => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { pathname: '/en/contributions', search: '', replace },
    });
    replace.mockReset();
    renderLine();
    await waitFor(() => expect(lineText()).toContain('2 h 30 min'));
    handler = () => status(401, { code: 'session_expired' });

    await refresh();

    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(lineText()).toContain('2 h 30 min');
    expect(lineText()).not.toContain('Total unavailable');
    expect(busy()).toBeNull();
  });
});

describe('ContributionRangeTotal busy and accessibility (US-04-06-web AC-6)', () => {
  it('shows the range alone while the first read is in flight (AC-6)', async () => {
    const first = deferred();
    handler = () => first.promise;

    renderLine();

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(lineText()).toContain('This week · Nov 23 – 29, 2026');
    expect(lineText()).not.toContain('Total');
    expect(busy()).toBeNull();
    await act(async () => first.resolve(total(150, 3)));
    await waitFor(() => expect(lineText()).toContain('2 h 30 min'));
  });

  it('keeps the shown total, dimmed with aria-busy, while a refetch is in flight, then clears it (AC-6)', async () => {
    renderLine();
    await waitFor(() => expect(lineText()).toContain('2 h 30 min'));
    expect(busy()).toBeNull();
    expect(screen.getByText('2 h 30 min').className).toContain('text-foreground');
    const next = deferred();
    handler = () => next.promise;

    await refresh();

    await waitFor(() => expect(busy()).not.toBeNull());
    expect(plain(busy()?.textContent ?? '')).toContain('2 h 30 min');
    const value = screen.getByText('2 h 30 min');
    expect(value.className).toContain('text-muted-foreground');
    expect(value.className).not.toContain('text-foreground');
    await act(async () => next.resolve(total(210, 4)));
    await waitFor(() => expect(lineText()).toContain('3 h 30 min'));
    expect(busy()).toBeNull();
    expect(screen.getByText('3 h 30 min').className).toContain('text-foreground');
  });

  it('keeps the previous total busy on a filter change, then shows the new one (AC-6)', async () => {
    const next = deferred();
    handler = (url) => (url.searchParams.get('to') ? next.promise : total(150, 3));
    const { rerender } = renderLine();
    await waitFor(() => expect(lineText()).toContain('2 h 30 min'));

    search = 'to=2026-11-28';
    rerender(<ContributionRangeTotal week={WEEK} />);

    await waitFor(() => expect(lineText()).toContain('Up to Nov 28, 2026'));
    expect(lineText()).toContain('2 h 30 min');
    expect(busy()).not.toBeNull();
    await act(async () => next.resolve(total(60, 1)));
    await waitFor(() => expect(lineText()).toContain('1 h'));
    expect(lineText()).not.toContain('2 h 30 min');
    expect(busy()).toBeNull();
  });

  it('is not a live region and has no focusable element (AC-6)', async () => {
    renderLine();
    await waitFor(() => expect(lineText()).toContain('2 h 30 min'));

    expect(document.querySelector('[aria-live]')).toBeNull();
    expect(document.querySelector('[role]')).toBeNull();
    expect(document.querySelector('a, button, input, [tabindex]')).toBeNull();
  });
});
