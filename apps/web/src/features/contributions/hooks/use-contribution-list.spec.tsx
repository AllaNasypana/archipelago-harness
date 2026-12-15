import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { TestProviders } from '@/test/render-with-i18n';
import { useContributionList } from './use-contribution-list';

let search = '';
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(search),
}));

const fetchMock = vi.fn<typeof fetch>();
type Handler = (url: URL) => Response | Promise<Response>;
let handler: Handler;

const item = (n: number) => ({
  id: `c-${n}`,
  date: '2026-11-23',
  durationMinutes: 30,
  note: null,
  goal: { id: `g-${n}`, name: `Goal ${n}`, archived: false, completed: false },
  project: { id: 'p-1', name: 'Plan', archived: false },
  version: 1,
  weekFinalized: false,
});
const pageOf = (from: number, to: number, nextCursor: string | null) =>
  new Response(
    JSON.stringify({
      items: Array.from({ length: to - from + 1 }, (_, i) => item(from + i)),
      nextCursor,
    }),
    { status: 200 },
  );
const status = (code: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status: code });
function deferred() {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
const cursorOf = (call: number) =>
  new URL((fetchMock.mock.calls[call] as [string])[0], 'http://x').searchParams.get('cursor');
const TWO_PAGES: Handler = (url) =>
  url.searchParams.get('cursor') === 'C1' ? pageOf(4, 5, null) : pageOf(1, 3, 'C1');

let client: QueryClient;
function Wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <TestProviders>{children}</TestProviders>
    </QueryClientProvider>
  );
}

function setup() {
  const seen = { views: new Set<string>(), loadMore: new Set<string>() };
  const hook = renderHook(
    () => {
      const list = useContributionList();
      seen.views.add(list.view);
      if (list.loadMore) seen.loadMore.add(list.loadMore.state);
      return list;
    },
    { wrapper: Wrapper },
  );
  return { ...hook, seen };
}
type Result = { current: ReturnType<typeof useContributionList> };
const ids = (result: Result) => result.current.contributions.map((row) => row.id);
const idle = (result: Result) => waitFor(() => expect(result.current.loadMore?.state).toBe('idle'));
const activate = (result: Result) =>
  act(async () => {
    result.current.loadMore?.onActivate();
  });

const original = window.location;
const replace = vi.fn();

beforeEach(() => {
  search = '';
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

describe('useContributionList rows (AC-1, AC-2)', () => {
  it('starts loading, then shows the first page as contributions (AC-1)', async () => {
    const { result } = setup();

    expect(result.current.view).toBe('loading');
    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(ids(result)).toEqual(['c-1', 'c-2', 'c-3']);
    expect(result.current.isDimmed).toBe(false);
  });

  it('keys the query by the list prefix and a fixed {}, with no cursor in it (AC-2, ADR-019)', async () => {
    const { result } = setup();
    await idle(result);
    await activate(result);
    await waitFor(() => expect(result.current.loadMore).toBeNull());

    const keys = client
      .getQueryCache()
      .getAll()
      .map((query) => query.queryKey);
    expect(keys).toEqual([['contributions', 'list', {}]]);
  });

  it('is none for an empty first page, with no control (AC-3)', async () => {
    handler = () => pageOf(1, 0, null);
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('none'));
    expect(result.current.contributions).toEqual([]);
    expect(result.current.loadMore).toBeNull();
  });

  it('has no control on the last page (AC-2)', async () => {
    handler = () => pageOf(1, 3, null);
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(result.current.loadMore).toBeNull();
  });

  it('appends the next page with the cursor, no duplicate and no gap, and drops the control at the end (AC-2)', async () => {
    const { result } = setup();
    await idle(result);

    await activate(result);

    await waitFor(() => expect(result.current.loadMore).toBeNull());
    expect(ids(result)).toEqual(['c-1', 'c-2', 'c-3', 'c-4', 'c-5']);
    expect(cursorOf(0)).toBeNull();
    expect(cursorOf(1)).toBe('C1');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('keeps the rows and makes only the control pending while a page loads (AC-2)', async () => {
    const next = deferred();
    handler = (url) =>
      url.searchParams.get('cursor') === 'C1' ? next.promise : pageOf(1, 3, 'C1');
    const { result } = setup();
    await idle(result);

    await activate(result);
    await waitFor(() => expect(result.current.loadMore?.state).toBe('pending'));
    expect(ids(result)).toHaveLength(3);
    await activate(result);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await act(async () => next.resolve(pageOf(4, 5, null)));
    await waitFor(() => expect(ids(result)).toHaveLength(5));
  });
});

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const GOAL = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const sentParams = (call = 0) =>
  Object.fromEntries(new URL((fetchMock.mock.calls[call] as [string])[0], 'http://x').searchParams);

describe('useContributionList filters of the URL (US-04-09-web AC-1, AC-3, AC-5)', () => {
  it('reads no filter as {}, never the shown week, and sends no filter key (AC-5)', async () => {
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('rows'));

    expect(result.current.filters).toEqual({});
    expect(result.current.hasFilters).toBe(false);
    expect(result.current.isRangeInvalid).toBe(false);
    expect(sentParams()).toEqual({});
  });

  it('sends the four filters of the URL, in the key as parsed, lower-cased (AC-1, AC-5)', async () => {
    search = `from=2026-12-01&to=2026-12-09&projectId=${ID.toUpperCase()}&goalId=${GOAL}`;
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('rows'));

    const filters = { from: '2026-12-01', to: '2026-12-09', projectId: ID, goalId: GOAL };
    expect(result.current.filters).toEqual(filters);
    expect(result.current.hasFilters).toBe(true);
    expect(sentParams()).toEqual(filters);
    expect(
      client
        .getQueryCache()
        .getAll()
        .map((query) => query.queryKey),
    ).toEqual([['contributions', 'list', filters]]);
  });

  it('drops a malformed or repeated value from the filters, the key and the request (AC-7e)', async () => {
    search = `from=2026-02-30&to=2026-12-09&projectId=abc&goalId=${GOAL}&goalId=${GOAL}&cursor=X`;
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('rows'));

    expect(result.current.filters).toEqual({ to: '2026-12-09' });
    expect(sentParams()).toEqual({ to: '2026-12-09' });
    expect(
      client
        .getQueryCache()
        .getAll()
        .map((query) => query.queryKey),
    ).toEqual([['contributions', 'list', { to: '2026-12-09' }]]);
  });

  it('keeps a UUID with no option in the request and an empty page is none (AC-7a)', async () => {
    search = `goalId=${GOAL}`;
    handler = () => pageOf(1, 0, null);
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('none'));

    expect(sentParams()).toEqual({ goalId: GOAL });
    expect(result.current.hasFilters).toBe(true);
  });

  it('on a URL change starts at page 1, keeps the old rows dimmed, then replaces them (AC-1, AC-5)', async () => {
    const next = deferred();
    handler = (url) =>
      url.searchParams.get('projectId') === ID ? next.promise : pageOf(1, 3, 'C1');
    const { result, rerender } = setup();
    await waitFor(() => expect(result.current.view).toBe('rows'));

    search = `projectId=${ID}`;
    rerender();

    await waitFor(() => expect(result.current.isDimmed).toBe(true));
    expect(ids(result)).toEqual(['c-1', 'c-2', 'c-3']);
    expect(cursorOf(1)).toBeNull();
    await act(async () => next.resolve(pageOf(7, 7, null)));
    await waitFor(() => expect(ids(result)).toEqual(['c-7']));
    expect(result.current.isDimmed).toBe(false);
  });

  it('returns the filters and the rows of the URL on Back and Forward, from the cache (AC-3)', async () => {
    handler = (url) =>
      url.searchParams.get('to') === '2026-12-09' ? pageOf(7, 7, null) : pageOf(1, 3, null);
    const { result, rerender } = setup();
    await waitFor(() => expect(ids(result)).toEqual(['c-1', 'c-2', 'c-3']));
    search = 'to=2026-12-09';
    rerender();
    await waitFor(() => expect(ids(result)).toEqual(['c-7']));

    search = '';
    rerender();

    await waitFor(() => expect(ids(result)).toEqual(['c-1', 'c-2', 'c-3']));
    expect(result.current.filters).toEqual({});
    search = 'to=2026-12-09';
    rerender();
    await waitFor(() => expect(ids(result)).toEqual(['c-7']));
    expect(result.current.filters).toEqual({ to: '2026-12-09' });
  });

  it('sends no request for a reversed pair and says the range is invalid (AC-4)', async () => {
    search = 'from=2026-12-09&to=2026-12-01';
    const { result } = setup();

    await act(() => new Promise((done) => setTimeout(done, 50)));

    expect(result.current.isRangeInvalid).toBe(true);
    expect(result.current.filters).toEqual({ from: '2026-12-09', to: '2026-12-01' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('leaves the invalid state for an ordered URL and reads it (AC-4)', async () => {
    search = 'from=2026-12-09&to=2026-12-01';
    const { result, rerender } = setup();
    await act(() => new Promise((done) => setTimeout(done, 20)));

    search = '';
    rerender();

    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(result.current.isRangeInvalid).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('is not range-invalid for a lone date or equal dates (AC-3)', async () => {
    search = 'from=2026-12-09&to=2026-12-09';
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('rows'));

    expect(result.current.isRangeInvalid).toBe(false);
  });
});

describe('useContributionList focus after the last page (AC-2, D-03-44)', () => {
  function Harness() {
    const { contributions, loadMore, rootRef } = useContributionList();
    return (
      <>
        <button type="button">Other control</button>
        <div ref={rootRef}>
          <table>
            <tbody>
              {contributions.map(({ id, goal }) => (
                <tr key={id}>
                  <th scope="row">
                    <a href={`/en/goals/${goal.id}`}>{goal.name}</a>
                  </th>
                  <td />
                </tr>
              ))}
            </tbody>
          </table>
          {loadMore ? (
            <button type="button" onClick={loadMore.onActivate}>
              Load more
            </button>
          ) : null}
        </div>
      </>
    );
  }
  const renderHarness = () => render(<Harness />, { wrapper: Wrapper });

  it('moves the focus to the Goal link of the first new row when it was on Load more (AC-2)', async () => {
    renderHarness();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Load more' }));

    const link = await screen.findByRole('link', { name: 'Goal 4' });
    await waitFor(() => expect(link).toHaveFocus());
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
  });

  it('leaves the focus where it is when it was not on Load more (AC-2)', async () => {
    const next = deferred();
    handler = (url) =>
      url.searchParams.get('cursor') === 'C1' ? next.promise : pageOf(1, 3, 'C1');
    renderHarness();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Load more' }));
    const other = screen.getByRole('button', { name: 'Other control' });
    act(() => other.focus());

    await act(async () => next.resolve(pageOf(4, 5, null)));

    await screen.findByRole('link', { name: 'Goal 4' });
    expect(other).toHaveFocus();
  });

  it('leaves the focus on a row link when Load more is clicked without taking the focus (AC-2)', async () => {
    const next = deferred();
    handler = (url) =>
      url.searchParams.get('cursor') === 'C1' ? next.promise : pageOf(1, 3, 'C1');
    renderHarness();
    const button = await screen.findByRole('button', { name: 'Load more' });
    const link = screen.getByRole('link', { name: 'Goal 1' });
    act(() => link.focus());

    fireEvent.click(button);
    await act(async () => next.resolve(pageOf(4, 5, null)));

    const firstNew = await screen.findByRole('link', { name: 'Goal 4' });
    expect(link).toHaveFocus();
    expect(firstNew).not.toHaveFocus();
  });

  it('keeps the focus on the control while more pages remain (AC-2)', async () => {
    handler = (url) =>
      url.searchParams.get('cursor') === null ? pageOf(1, 3, 'C1') : pageOf(4, 5, 'C2');
    renderHarness();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Load more' }));

    await screen.findByRole('link', { name: 'Goal 4' });
    expect(screen.getByRole('button', { name: 'Load more' })).toHaveFocus();
  });
});

describe('useContributionList failure (AC-2, AC-3)', () => {
  it('keeps the rows, reports failed and does not retry on its own (AC-2, D-03-42)', async () => {
    handler = (url) => (url.searchParams.get('cursor') === 'C1' ? status(500) : pageOf(1, 3, 'C1'));
    const { result } = setup();
    await idle(result);

    await activate(result);

    await waitFor(() => expect(result.current.loadMore?.state).toBe('failed'));
    expect(result.current.view).toBe('rows');
    expect(ids(result)).toHaveLength(3);
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('repeats the same cursor on Try again and appends on success (AC-2)', async () => {
    let fail = true;
    handler = (url) => {
      if (url.searchParams.get('cursor') !== 'C1') return pageOf(1, 3, 'C1');
      return fail ? status(400, { code: 'validation_failed' }) : pageOf(4, 5, null);
    };
    const { result } = setup();
    await idle(result);
    await activate(result);
    await waitFor(() => expect(result.current.loadMore?.state).toBe('failed'));
    fail = false;

    await activate(result);

    await waitFor(() => expect(ids(result)).toHaveLength(5));
    expect(cursorOf(2)).toBe('C1');
    expect(result.current.loadMore).toBeNull();
  });

  it('shows the first-read error and does not retry or refetch on window focus (AC-3, D-03-42)', async () => {
    handler = () => status(500, { code: 'unexpected' });
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('error'));
    await act(async () => {
      window.dispatchEvent(new Event('focus'));
      document.dispatchEvent(new Event('visibilitychange'));
      await new Promise((done) => setTimeout(done, 50));
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('repeats the first read only on Try again (AC-3)', async () => {
    let fail = true;
    handler = () => (fail ? status(500, { code: 'unexpected' }) : pageOf(1, 2, null));
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe('error'));
    fail = false;

    await act(async () => result.current.retry.onRetry());

    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('useContributionList session end (AC-4)', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { pathname: '/en/contributions', search: '', replace },
    });
    replace.mockReset();
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'replaces the page and stays loading, never error or none, for a first page %s (AC-4)',
    async (code) => {
      handler = () => status(401, { code });
      const { result, seen } = setup();

      await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));

      expect(replace).toHaveBeenCalledWith(
        '/api/session/clear?locale=en&returnTo=%2Fen%2Fcontributions',
      );
      expect(result.current.view).toBe('loading');
      expect(seen.views).toEqual(new Set(['loading']));
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('redirects on a next page, keeps the rows and the control pending, never failed (AC-4)', async () => {
    handler = (url) =>
      url.searchParams.get('cursor') === 'C1'
        ? status(401, { code: 'session_expired' })
        : pageOf(1, 3, 'C1');
    const { result, seen } = setup();
    await idle(result);

    await activate(result);

    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(result.current.view).toBe('rows');
    expect(result.current.loadMore?.state).toBe('pending');
    expect(seen.loadMore.has('failed')).toBe(false);
    expect(seen.views.has('error')).toBe(false);
  });
});
