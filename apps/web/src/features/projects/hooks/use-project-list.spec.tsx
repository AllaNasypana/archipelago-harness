import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { TestProviders } from '@/test/render-with-i18n';
import { useProjectList } from './use-project-list';

const state = vi.hoisted(() => ({ params: new URLSearchParams() }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => state.params,
  usePathname: () => '/en/projects',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

const LIST_KEY = ['projects', 'list'];
const fetchMock = vi.fn<typeof fetch>();
type Handler = (url: URL) => Response | Promise<Response>;
let handler: Handler;

const item = (n: number) => ({
  id: `p-${n}`,
  name: `Project ${n}`,
  priority: 'P2',
  status: 'active',
  goalCount: n,
});
const pageOf = (from: number, to: number, nextCursor: string | null) =>
  new Response(
    JSON.stringify({
      items: Array.from({ length: to - from + 1 }, (_, i) => item(from + i)),
      nextCursor,
    }),
    { status: 200 },
  );
const empty = () => pageOf(1, 0, null);
const status = (code: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status: code });
/** A response the test resolves by hand. */
function deferred() {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
const urlOf = (call: number) => new URL((fetchMock.mock.calls[call] as [string])[0], 'http://x');
const cursorOf = (call: number) => urlOf(call).searchParams.get('cursor');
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

type Result = { current: ReturnType<typeof useProjectList> };
function setup() {
  const seen = { views: new Set<string>(), loadMore: new Set<string>() };
  const hook = renderHook(
    () => {
      const list = useProjectList();
      seen.views.add(list.view);
      if (list.loadMore) seen.loadMore.add(list.loadMore.state);
      return list;
    },
    { wrapper: Wrapper },
  );
  return { ...hook, seen };
}
const names = (projects: { name: string }[]) => projects.map((project) => project.name);
const idle = (result: Result) => waitFor(() => expect(result.current.loadMore?.state).toBe('idle'));
const activate = (result: Result) =>
  act(async () => {
    result.current.loadMore?.onActivate();
  });
const setStatus = (value: string | null) => {
  state.params = new URLSearchParams(value === null ? '' : `status=${value}`);
};

const original = window.location;
const replace = vi.fn();

beforeEach(() => {
  state.params = new URLSearchParams();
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

describe('useProjectList rows (AC-1, AC-2)', () => {
  it('starts loading, then shows the first page of the URL status with the counts (AC-1)', async () => {
    setStatus('archived');
    const { result } = setup();

    expect(result.current.view).toBe('loading');
    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(names(result.current.projects)).toEqual(['Project 1', 'Project 2', 'Project 3']);
    expect(result.current.projects.map((project) => project.goalCount)).toEqual([1, 2, 3]);
    expect(result.current.status).toBe('archived');
    expect(result.current.isDimmed).toBe(false);
    expect(urlOf(0).pathname).toBe('/api/projects');
    expect(urlOf(0).searchParams.get('status')).toBe('archived');
    expect(cursorOf(0)).toBeNull();
  });

  it.each([
    ['no status', null],
    ['an unknown status', 'deleted'],
  ])('reads Active for %s, always sending the status (AC-1, D14)', async (_name, value) => {
    setStatus(value);
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(result.current.status).toBe('active');
    expect(urlOf(0).searchParams.get('status')).toBe('active');
  });

  it('has no Load More control on the last page (AC-1)', async () => {
    handler = () => pageOf(1, 3, null);
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(result.current.loadMore).toBeNull();
  });

  it('offers an idle Load More while nextCursor is set (AC-1, AC-2)', async () => {
    const { result } = setup();

    await idle(result);
    expect(result.current.view).toBe('rows');
  });

  it('is none for an empty first page of the URL status (AC-5)', async () => {
    handler = empty;
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('none'));
    expect(result.current.projects).toEqual([]);
    expect(result.current.loadMore).toBeNull();
  });

  it('appends the next page with the cursor, no duplicate and no gap, and drops the control after the last page (AC-2)', async () => {
    const { result } = setup();
    await idle(result);

    await activate(result);

    await waitFor(() => expect(result.current.loadMore).toBeNull());
    expect(names(result.current.projects)).toEqual([
      'Project 1',
      'Project 2',
      'Project 3',
      'Project 4',
      'Project 5',
    ]);
    expect(cursorOf(1)).toBe('C1');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('keeps the rows and makes only the control pending while a page loads, and ignores a second activation (AC-2)', async () => {
    const next = deferred();
    handler = (url) =>
      url.searchParams.get('cursor') === 'C1' ? next.promise : pageOf(1, 3, 'C1');
    const { result } = setup();
    await idle(result);

    await activate(result);
    await waitFor(() => expect(result.current.loadMore?.state).toBe('pending'));
    expect(names(result.current.projects)).toHaveLength(3);
    expect(result.current.isDimmed).toBe(false);
    await activate(result);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await act(async () => next.resolve(pageOf(4, 5, null)));
    await waitFor(() => expect(result.current.projects).toHaveLength(5));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('useProjectList focus after the last page (AC-2, D-03-44)', () => {
  function Harness() {
    const { projects, loadMore, rootRef } = useProjectList();
    return (
      <>
        <button type="button">Other control</button>
        <div ref={rootRef}>
          <table>
            <tbody>
              {projects.map(({ id, name }) => (
                <tr key={id}>
                  <th scope="row">
                    <a href={`/en/projects/${id}`}>{name}</a>
                  </th>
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

  it('moves the focus to the name link of the first new row when it was on Load more (AC-2)', async () => {
    renderHarness();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Load more' }));

    const link = await screen.findByRole('link', { name: 'Project 4' });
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

    await screen.findByRole('link', { name: 'Project 4' });
    expect(other).toHaveFocus();
  });

  it('keeps the focus on the control while more pages remain (AC-2)', async () => {
    handler = (url) =>
      url.searchParams.get('cursor') === null ? pageOf(1, 3, 'C1') : pageOf(4, 5, 'C2');
    renderHarness();
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Load more' }));

    await screen.findByRole('link', { name: 'Project 4' });
    expect(screen.getByRole('button', { name: 'Load more' })).toHaveFocus();
  });
});

describe('useProjectList Load More failure (AC-4)', () => {
  it('keeps the rows, reports failed and does not retry on its own (AC-4, D-03-42)', async () => {
    handler = (url) => (url.searchParams.get('cursor') === 'C1' ? status(500) : pageOf(1, 3, 'C1'));
    const { result } = setup();
    await idle(result);

    await activate(result);

    await waitFor(() => expect(result.current.loadMore?.state).toBe('failed'));
    expect(result.current.view).toBe('rows');
    expect(names(result.current.projects)).toHaveLength(3);
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['a 400 invalid cursor', () => status(400, { code: 'validation_failed' })],
    ['a 500', () => status(500, { code: 'unexpected' })],
    ['a network failure', () => Promise.reject(new TypeError('network'))],
  ])('reports failed for %s (AC-4)', async (_name, failure) => {
    handler = (url) => (url.searchParams.get('cursor') === 'C1' ? failure() : pageOf(1, 3, 'C1'));
    const { result } = setup();
    await idle(result);

    await activate(result);

    await waitFor(() => expect(result.current.loadMore?.state).toBe('failed'));
    expect(result.current.view).toBe('rows');
  });

  it('Try again repeats the same cursor and appends on success, clearing the failure (AC-4)', async () => {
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

    await waitFor(() => expect(result.current.projects).toHaveLength(5));
    expect(cursorOf(2)).toBe('C1');
    expect(result.current.loadMore).toBeNull();
  });

  it('shows the first-rows error when the first page fails (AC-5)', async () => {
    handler = () => status(500, { code: 'unexpected' });
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('error'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('useProjectList status change (AC-3)', () => {
  it('keeps the old rows dimmed with Load More blocked until the first page of the new status replaces them (AC-2, AC-3)', async () => {
    const fresh = deferred();
    handler = (url) => (url.searchParams.get('status') === 'all' ? fresh.promise : TWO_PAGES(url));
    const { result, rerender } = setup();
    await idle(result);

    setStatus('all');
    rerender();

    await waitFor(() => expect(result.current.isDimmed).toBe(true));
    expect(result.current.view).toBe('rows');
    expect(names(result.current.projects)).toEqual(['Project 1', 'Project 2', 'Project 3']);
    expect(result.current.loadMore?.state).toBe('blocked');
    const calls = fetchMock.mock.calls.length;
    await activate(result);
    expect(fetchMock).toHaveBeenCalledTimes(calls);

    await act(async () => fresh.resolve(pageOf(10, 11, null)));
    await waitFor(() =>
      expect(names(result.current.projects)).toEqual(['Project 10', 'Project 11']),
    );
    expect(result.current.isDimmed).toBe(false);
    expect(result.current.status).toBe('all');
    expect(cursorOf(fetchMock.mock.calls.length - 1)).toBeNull();
  });

  it('clears a Load More failure of the previous status (AC-4)', async () => {
    const fresh = deferred();
    handler = (url) => {
      if (url.searchParams.get('status') === 'all') return fresh.promise;
      return url.searchParams.get('cursor') === 'C1' ? status(500) : pageOf(1, 3, 'C1');
    };
    const { result, rerender } = setup();
    await idle(result);
    await activate(result);
    await waitFor(() => expect(result.current.loadMore?.state).toBe('failed'));

    setStatus('all');
    rerender();

    await waitFor(() => expect(result.current.isDimmed).toBe(true));
    expect(result.current.loadMore?.state).not.toBe('failed');
    await act(async () => fresh.resolve(pageOf(10, 11, 'D1')));
    await idle(result);
  });

  it.each([
    ['archived', 'active'],
    ['active', 'archived'],
    ['all', 'active'],
  ])(
    'is loading, never none, while %s (empty) is replaced by %s (AC-3, AC-5)',
    async (from, to) => {
      const fresh = deferred();
      setStatus(from);
      handler = (url) => (url.searchParams.get('status') === to ? fresh.promise : empty());
      const { result, rerender, seen } = setup();
      await waitFor(() => expect(result.current.view).toBe('none'));
      seen.views.clear();

      setStatus(to);
      rerender();

      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
      expect(result.current.view).toBe('loading');
      expect(result.current.projects).toEqual([]);
      expect(result.current.loadMore).toBeNull();
      expect(seen.views.has('none')).toBe(false);
      expect(seen.views.has('error')).toBe(false);

      await act(async () => fresh.resolve(pageOf(1, 2, null)));
      await waitFor(() => expect(result.current.view).toBe('rows'));
      expect(seen.views.has('none')).toBe(false);
    },
  );

  it('is none when the new status own first page is loaded and empty (AC-3, AC-5)', async () => {
    handler = (url) => (url.searchParams.get('status') === 'archived' ? empty() : TWO_PAGES(url));
    const { result, rerender } = setup();
    await idle(result);

    setStatus('archived');
    rerender();

    await waitFor(() => expect(result.current.view).toBe('none'));
    expect(result.current.isDimmed).toBe(false);
  });

  it('shows a cached empty status as none at once when the URL goes back to it (AC-3, AC-5)', async () => {
    setStatus('archived');
    handler = (url) => (url.searchParams.get('status') === 'archived' ? empty() : TWO_PAGES(url));
    const { result, rerender } = setup();
    await waitFor(() => expect(result.current.view).toBe('none'));
    setStatus('active');
    rerender();
    await idle(result);

    setStatus('archived');
    rerender();

    expect(result.current.view).toBe('none');
    expect(result.current.isDimmed).toBe(false);
  });
});

describe('useProjectList refetch (AC-6)', () => {
  const invalidate = () =>
    act(async () => {
      void client.invalidateQueries({ queryKey: LIST_KEY });
    });

  it('re-reads the loaded pages in order after an invalidation, with Load More blocked meanwhile (AC-2, AC-6)', async () => {
    const { result } = setup();
    await idle(result);
    await activate(result);
    await waitFor(() => expect(result.current.projects).toHaveLength(5));
    const refetch = deferred();
    handler = (url) => (url.searchParams.get('cursor') === null ? refetch.promise : TWO_PAGES(url));
    fetchMock.mockClear();

    await invalidate();

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(result.current.view).toBe('rows');
    expect(result.current.projects).toHaveLength(5);
    await act(async () => refetch.resolve(pageOf(1, 3, 'C1')));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(cursorOf(0)).toBeNull();
    expect(cursorOf(1)).toBe('C1');
  });

  it('shows the new count after an invalidation (AC-6)', async () => {
    const { result } = setup();
    await idle(result);
    handler = () =>
      new Response(JSON.stringify({ items: [{ ...item(1), goalCount: 9 }], nextCursor: null }), {
        status: 200,
      });

    await invalidate();

    await waitFor(() => expect(result.current.projects[0]?.goalCount).toBe(9));
  });

  it('blocks Load More while the loaded pages refetch and ignores an activation (AC-2)', async () => {
    const { result } = setup();
    await idle(result);
    const refetch = deferred();
    handler = () => refetch.promise;
    fetchMock.mockClear();

    await invalidate();

    await waitFor(() => expect(result.current.loadMore?.state).toBe('blocked'));
    await activate(result);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await act(async () => refetch.resolve(pageOf(1, 3, 'C1')));
    await idle(result);
  });

  it('replaces the rows with the first-rows error when the refetch fails, and Try again brings them back (AC-6)', async () => {
    const { result } = setup();
    await idle(result);
    handler = () => status(500, { code: 'unexpected' });

    await invalidate();

    await waitFor(() => expect(result.current.view).toBe('error'));
    handler = TWO_PAGES;
    await act(async () => result.current.retry.onRetry());

    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(names(result.current.projects)).toEqual(['Project 1', 'Project 2', 'Project 3']);
  });

  it('marks Try again pending while it refetches (AC-5, AC-6)', async () => {
    handler = () => status(500);
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe('error'));
    const again = deferred();
    handler = () => again.promise;

    await act(async () => result.current.retry.onRetry());

    await waitFor(() => expect(result.current.retry.isPending).toBe(true));
    await act(async () => again.resolve(pageOf(1, 3, null)));
    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(result.current.retry.isPending).toBe(false);
  });

  it('shows the cached rows at once on a remount and refetches them (AC-3)', async () => {
    const first = setup();
    await idle(first.result);
    first.unmount();
    const before = fetchMock.mock.calls.length;

    const { result } = setup();

    expect(result.current.view).toBe('rows');
    expect(names(result.current.projects)).toHaveLength(3);
    await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(before));
  });
});

describe('useProjectList session end (AC-4)', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { pathname: '/en/projects', search: '?status=all', replace },
    });
    replace.mockReset();
  });

  it('replaces the page and stays in the loading view, never error or none, when the first page says session_expired (AC-4)', async () => {
    setStatus('all');
    handler = () => status(401, { code: 'session_expired' });
    const { result, seen } = setup();

    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));

    expect(replace).toHaveBeenCalledWith(
      '/api/session/clear?locale=en&returnTo=%2Fen%2Fprojects%3Fstatus%3Dall',
    );
    expect(result.current.view).toBe('loading');
    expect(seen.views).toEqual(new Set(['loading']));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['session_invalid', 'session_missing'])(
    'redirects for a first page %s too, without an error (AC-4)',
    async (code) => {
      handler = () => status(401, { code });
      const { seen } = setup();

      await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
      expect(seen.views.has('error')).toBe(false);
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

  it('redirects when a refetch of loaded rows says session_expired, without an error (AC-4, AC-6)', async () => {
    const { result, seen } = setup();
    await idle(result);
    handler = () => status(401, { code: 'session_expired' });

    await act(async () => {
      void client.invalidateQueries({ queryKey: LIST_KEY });
    });

    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(seen.views.has('error')).toBe(false);
  });

  it('stays loading, not none, when session_expired answers a status change over an empty placeholder (AC-3, AC-4)', async () => {
    setStatus('archived');
    handler = (url) =>
      url.searchParams.get('status') === 'active'
        ? status(401, { code: 'session_expired' })
        : empty();
    const { result, rerender, seen } = setup();
    await waitFor(() => expect(result.current.view).toBe('none'));
    seen.views.clear();

    setStatus('active');
    rerender();

    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(result.current.view).toBe('loading');
    expect(seen.views.has('none')).toBe(false);
    expect(seen.views.has('error')).toBe(false);
  });
});
