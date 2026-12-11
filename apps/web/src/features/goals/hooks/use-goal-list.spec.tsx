import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
import { TestProviders } from '@/test/render-with-i18n';
import { useGoalList } from './use-goal-list';

const state = vi.hoisted(() => ({ params: new URLSearchParams() }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => state.params,
  usePathname: () => '/en/goals',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

const fetchMock = vi.fn<typeof fetch>();
type Handler = (url: URL) => Response | Promise<Response>;
let handler: Handler;

const item = (n: number) => ({
  id: `g-${n}`,
  name: `Goal ${n}`,
  priority: 'P2',
  status: 'active',
  archived: false,
  progress: 0,
  project: { name: 'Plan', archived: false },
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
/** A response the test resolves by hand. */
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
      const list = useGoalList();
      seen.views.add(list.view);
      if (list.loadMore) seen.loadMore.add(list.loadMore.state);
      return list;
    },
    { wrapper: Wrapper },
  );
  return { ...hook, seen };
}
const names = (goals: { name: string }[]) => goals.map((goal) => goal.name);
const idle = (result: { current: ReturnType<typeof useGoalList> }) =>
  waitFor(() => expect(result.current.loadMore?.state).toBe('idle'));
const activate = (result: { current: ReturnType<typeof useGoalList> }) =>
  act(async () => {
    result.current.loadMore?.onActivate();
  });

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

describe('useGoalList rows (AC-1, AC-2)', () => {
  it('starts loading, then shows the first page with the URL filters (AC-1, AC-6)', async () => {
    state.params = new URLSearchParams('view=archived');
    const { result } = setup();

    expect(result.current.view).toBe('loading');
    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(names(result.current.goals)).toEqual(['Goal 1', 'Goal 2', 'Goal 3']);
    expect(result.current.filters).toEqual({ view: 'archived' });
    expect(result.current.isDimmed).toBe(false);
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

  it('is none for an empty first page (AC-6)', async () => {
    handler = () => pageOf(1, 0, null);
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('none'));
    expect(result.current.goals).toEqual([]);
    expect(result.current.loadMore).toBeNull();
  });

  it('appends the next page with the cursor, no duplicate and no gap, and drops the control after the last page (AC-2)', async () => {
    const { result } = setup();
    await idle(result);

    await activate(result);

    await waitFor(() => expect(result.current.loadMore).toBeNull());
    expect(names(result.current.goals)).toEqual(['Goal 1', 'Goal 2', 'Goal 3', 'Goal 4', 'Goal 5']);
    expect(cursorOf(0)).toBeNull();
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
    expect(names(result.current.goals)).toHaveLength(3);
    expect(result.current.isDimmed).toBe(false);
    await activate(result);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await act(async () => next.resolve(pageOf(4, 5, null)));
    await waitFor(() => expect(result.current.goals).toHaveLength(5));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('useGoalList focus after the last page (AC-2, D-03-44, approval of 2026-12-07)', () => {
  function Harness() {
    const { goals, loadMore, rootRef } = useGoalList();
    return (
      <>
        <button type="button">Other control</button>
        <div ref={rootRef}>
          <table>
            <tbody>
              {goals.map(({ id, name }) => (
                <tr key={id}>
                  <th scope="row">
                    <a href={`/en/goals/${id}`}>{name}</a>
                  </th>
                  <td>
                    <a href={`/en/goals/${id}/edit`}>Edit {name}</a>
                  </td>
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

    const link = await screen.findByRole('link', { name: 'Goal 4' });
    await waitFor(() => expect(link).toHaveFocus());
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
  });

  /**
   * Chrome blurs a focused element that leaves the DOM: `blur` and a bubbling `focusout` fire on it
   * while it is still connected, then the focus is on the body (no `focusin`). jsdom fires none.
   */
  function blurFocusedOnRemoval() {
    const blurIfFocused = (node: Node) => {
      const focused = document.activeElement;
      if (!(focused instanceof HTMLElement) || focused === document.body) return;
      if (!node.contains(focused)) return;
      focused.dispatchEvent(new FocusEvent('blur', { relatedTarget: null }));
      focused.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    };
    const removeChild = Node.prototype.removeChild;
    const remove = Element.prototype.remove;
    const removeChildSpy = vi.spyOn(Node.prototype, 'removeChild').mockImplementation(function <
      T extends Node,
    >(this: Node, child: T): T {
      blurIfFocused(child);
      return removeChild.call(this, child) as T;
    });
    const removeSpy = vi.spyOn(Element.prototype, 'remove').mockImplementation(function (
      this: Element,
    ) {
      blurIfFocused(this);
      remove.call(this);
    });
    onTestFinished(() => {
      removeChildSpy.mockRestore();
      removeSpy.mockRestore();
    });
  }

  it('moves the focus to the first new row when the focused Load more is blurred as it leaves the DOM after the last page, as in Chrome (AC-2, approval 1, F7)', async () => {
    blurFocusedOnRemoval();
    const next = deferred();
    handler = (url) =>
      url.searchParams.get('cursor') === 'C1' ? next.promise : pageOf(1, 3, 'C1');
    renderHarness();
    const user = userEvent.setup();
    const button = await screen.findByRole('button', { name: 'Load more' });
    await user.click(button);
    expect(button).toHaveFocus();

    await act(async () => next.resolve(pageOf(4, 5, null)));

    const firstNew = await screen.findByRole('link', { name: 'Goal 4' });
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull());
    await waitFor(() => expect(firstNew).toHaveFocus());
  });

  it('leaves the focus where it is when it was not on Load more (AC-2, approval 1)', async () => {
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
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
    expect(other).toHaveFocus();
  });

  it.each([
    ['name', 'Goal 1'],
    ['Edit', 'Edit Goal 1'],
  ])(
    'leaves the focus on a row %s link when Load more is clicked without taking the focus (approval 1, F1)',
    async (_, linkName) => {
      const next = deferred();
      handler = (url) =>
        url.searchParams.get('cursor') === 'C1' ? next.promise : pageOf(1, 3, 'C1');
      renderHarness();
      const button = await screen.findByRole('button', { name: 'Load more' });
      const link = screen.getByRole('link', { name: linkName });
      act(() => link.focus());

      // A pointer click that does not focus the button (Safari, Firefox on macOS): user-event
      // always focuses it on mousedown, so the click is dispatched without moving the focus.
      fireEvent.click(button);
      await act(async () => next.resolve(pageOf(4, 5, null)));

      const firstNew = await screen.findByRole('link', { name: 'Goal 4' });
      await waitFor(() => expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull());
      expect(link).toHaveFocus();
      expect(firstNew).not.toHaveFocus();
    },
  );

  it('leaves the focus on the page when it drops from Load more to the body during the load (approval 1, F5)', async () => {
    const next = deferred();
    handler = (url) =>
      url.searchParams.get('cursor') === 'C1' ? next.promise : pageOf(1, 3, 'C1');
    renderHarness();
    const button = await screen.findByRole('button', { name: 'Load more' });
    act(() => button.focus());
    fireEvent.click(button);

    // A click on a non-focusable area: the focus goes to the body, so no focusin fires.
    act(() => button.blur());
    expect(document.body).toHaveFocus();
    await act(async () => next.resolve(pageOf(4, 5, null)));

    const firstNew = await screen.findByRole('link', { name: 'Goal 4' });
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull());
    expect(firstNew).not.toHaveFocus();
    expect(document.body).toHaveFocus();
  });

  it('keeps the focus on the control while more pages remain (AC-2)', async () => {
    handler = (url) => {
      const cursor = url.searchParams.get('cursor');
      return cursor === null ? pageOf(1, 3, 'C1') : pageOf(4, 5, 'C2');
    };
    renderHarness();
    const user = userEvent.setup();
    const button = await screen.findByRole('button', { name: 'Load more' });

    await user.click(button);

    await screen.findByRole('link', { name: 'Goal 4' });
    expect(screen.getByRole('button', { name: 'Load more' })).toHaveFocus();
  });
});

describe('useGoalList failure (AC-4)', () => {
  it('keeps the rows, reports failed and does not retry on its own (AC-4, D-03-42)', async () => {
    handler = (url) => (url.searchParams.get('cursor') === 'C1' ? status(500) : pageOf(1, 3, 'C1'));
    const { result } = setup();
    await idle(result);

    await activate(result);

    await waitFor(() => expect(result.current.loadMore?.state).toBe('failed'));
    expect(result.current.view).toBe('rows');
    expect(names(result.current.goals)).toHaveLength(3);
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(fetchMock).toHaveBeenCalledTimes(2);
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

    await waitFor(() => expect(result.current.goals).toHaveLength(5));
    expect(cursorOf(2)).toBe('C1');
    expect(result.current.loadMore).toBeNull();
  });

  it('shows the first-rows error when the first page fails (AC-6)', async () => {
    handler = () => status(500, { code: 'unexpected' });
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('error'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('useGoalList filter change (AC-3)', () => {
  it('keeps the old rows dimmed with Load More blocked until the new first page replaces them (AC-2, AC-3)', async () => {
    const fresh = deferred();
    handler = (url) => (url.searchParams.get('view') === 'all' ? fresh.promise : TWO_PAGES(url));
    const { result, rerender } = setup();
    await idle(result);

    state.params = new URLSearchParams('view=all');
    rerender();

    await waitFor(() => expect(result.current.isDimmed).toBe(true));
    expect(result.current.view).toBe('rows');
    expect(names(result.current.goals)).toEqual(['Goal 1', 'Goal 2', 'Goal 3']);
    expect(result.current.loadMore?.state).toBe('blocked');
    const calls = fetchMock.mock.calls.length;
    await activate(result);
    expect(fetchMock).toHaveBeenCalledTimes(calls);

    await act(async () => fresh.resolve(pageOf(10, 11, null)));
    await waitFor(() => expect(names(result.current.goals)).toEqual(['Goal 10', 'Goal 11']));
    expect(result.current.isDimmed).toBe(false);
    expect(result.current.filters).toEqual({ view: 'all' });
    expect(cursorOf(fetchMock.mock.calls.length - 1)).toBeNull();
  });

  it('is loading, never none, while a filter with no Goals is replaced, then shows the new rows (AC-1, D-04-19)', async () => {
    const fresh = deferred();
    handler = (url) =>
      url.searchParams.get('view') === 'all' ? fresh.promise : pageOf(1, 0, null);
    const { result, rerender, seen } = setup();
    await waitFor(() => expect(result.current.view).toBe('none'));
    seen.views.clear();

    state.params = new URLSearchParams('view=all');
    rerender();

    await waitFor(() => expect(result.current.isDimmed).toBe(true));
    expect(result.current.view).toBe('loading');
    expect(result.current.goals).toEqual([]);
    expect(result.current.loadMore).toBeNull();
    await act(async () => fresh.resolve(pageOf(10, 11, null)));
    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(names(result.current.goals)).toEqual(['Goal 10', 'Goal 11']);
    expect(seen.views.has('none')).toBe(false);
    expect(seen.views.has('error')).toBe(false);
  });

  it('is none when the new filter has its own empty first page (AC-1)', async () => {
    handler = (url) =>
      url.searchParams.get('view') === 'all' ? pageOf(1, 0, null) : TWO_PAGES(url);
    const { result, rerender } = setup();
    await idle(result);

    state.params = new URLSearchParams('view=all');
    rerender();

    await waitFor(() => expect(result.current.view).toBe('none'));
    expect(result.current.isDimmed).toBe(false);
    expect(result.current.goals).toEqual([]);
  });

  it('clears a Load More failure of the previous key (AC-4)', async () => {
    const fresh = deferred();
    handler = (url) => {
      if (url.searchParams.get('view') === 'all') return fresh.promise;
      return url.searchParams.get('cursor') === 'C1' ? status(500) : pageOf(1, 3, 'C1');
    };
    const { result, rerender } = setup();
    await idle(result);
    await activate(result);
    await waitFor(() => expect(result.current.loadMore?.state).toBe('failed'));

    state.params = new URLSearchParams('view=all');
    rerender();

    await waitFor(() => expect(result.current.isDimmed).toBe(true));
    expect(result.current.loadMore?.state).not.toBe('failed');
    await act(async () => fresh.resolve(pageOf(10, 11, 'D1')));
    await idle(result);
  });
});

describe('useGoalList refetch (AC-8, C1)', () => {
  const invalidate = () =>
    act(async () => {
      void client.invalidateQueries({ queryKey: GOAL_LIST_QUERY_KEY });
    });

  it('re-reads the loaded pages in order after an invalidation, with Load More blocked meanwhile (AC-2, AC-7)', async () => {
    const { result } = setup();
    await idle(result);
    await activate(result);
    await waitFor(() => expect(result.current.goals).toHaveLength(5));
    const refetch = deferred();
    handler = (url) => (url.searchParams.get('cursor') === null ? refetch.promise : TWO_PAGES(url));
    fetchMock.mockClear();

    await invalidate();

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(result.current.view).toBe('rows');
    expect(result.current.goals).toHaveLength(5);
    await act(async () => refetch.resolve(pageOf(1, 3, 'C1')));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(cursorOf(0)).toBeNull();
    expect(cursorOf(1)).toBe('C1');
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

  it('replaces the rows with the first-rows error when the refetch fails, and Try again brings them back (AC-8)', async () => {
    const { result } = setup();
    await idle(result);
    handler = () => status(500, { code: 'unexpected' });

    await act(async () => {
      void client.invalidateQueries({ queryKey: GOAL_LIST_QUERY_KEY });
    });

    await waitFor(() => expect(result.current.view).toBe('error'));
    handler = TWO_PAGES;
    await act(async () => result.current.retry.onRetry());

    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(names(result.current.goals)).toEqual(['Goal 1', 'Goal 2', 'Goal 3']);
  });

  it('marks Try again pending while it refetches (AC-8)', async () => {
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

  it('shows the cached rows at once on a remount and refetches them (AC-3, C1)', async () => {
    const first = setup();
    await idle(first.result);
    first.unmount();
    const before = fetchMock.mock.calls.length;

    const { result } = setup();

    expect(result.current.view).toBe('rows');
    expect(names(result.current.goals)).toHaveLength(3);
    await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(before));
  });
});

describe('useGoalList session end (AC-5, approval 2)', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { pathname: '/en/goals', search: '?view=all', replace },
    });
    replace.mockReset();
  });

  it('replaces the page and stays in the loading view, never error or none, when the first page says session_expired (approval 2)', async () => {
    handler = () => status(401, { code: 'session_expired' });
    const { result, seen } = setup();

    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));

    expect(replace).toHaveBeenCalledWith(
      '/api/session/clear?locale=en&returnTo=%2Fen%2Fgoals%3Fview%3Dall',
    );
    expect(result.current.view).toBe('loading');
    expect(seen.views).toEqual(new Set(['loading']));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['session_invalid', 'session_missing'])(
    'redirects for a first page %s too, without an error (AC-5)',
    async (code) => {
      handler = () => status(401, { code });
      const { seen } = setup();

      await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
      expect(seen.views.has('error')).toBe(false);
    },
  );

  it('redirects on a next page, keeps the rows and the control pending, never failed (AC-5)', async () => {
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

  it('redirects when a refetch of loaded rows says session_expired, without an error (AC-5, AC-8)', async () => {
    const { result, seen } = setup();
    await idle(result);
    handler = () => status(401, { code: 'session_expired' });

    await act(async () => {
      void client.invalidateQueries({ queryKey: GOAL_LIST_QUERY_KEY });
    });

    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(seen.views.has('error')).toBe(false);
  });

  it('stays loading when session_expired answers a filter change over an empty placeholder (AC-3)', async () => {
    handler = (url) =>
      url.searchParams.get('view') === 'all'
        ? status(401, { code: 'session_expired' })
        : pageOf(1, 0, null);
    const { result, rerender } = setup();
    await waitFor(() => expect(result.current.view).toBe('none'));

    state.params = new URLSearchParams('view=all');
    rerender();

    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(result.current.view).toBe('loading');
    expect(result.current.goals).toEqual([]);
  });

  it('is loading, not an empty rows view, when a refetch says session_expired and no row is cached (AC-3, D-04-19)', async () => {
    handler = () => pageOf(1, 0, null);
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe('none'));
    handler = () => status(401, { code: 'session_expired' });

    await act(async () => {
      void client.invalidateQueries({ queryKey: GOAL_LIST_QUERY_KEY });
    });

    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(result.current.view).toBe('loading');
    expect(result.current.goals).toEqual([]);
  });
});
