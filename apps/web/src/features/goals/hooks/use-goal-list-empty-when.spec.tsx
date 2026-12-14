import {
  QueryClient,
  QueryClientProvider,
  useInfiniteQuery,
  useMutation,
} from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { PageRereadListener } from '@/components/layout/page-reread-listener';
import { dropAllMarks } from '@/lib/utils/page-reread-store';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { TestProviders } from '@/test/render-with-i18n';
import type { GoalListFilters, GoalListPage } from '../types';
import { goalListKeyFilters } from '../utils/goal-list-key-filters';
import { goalListQueryKey, goalListQueryOptions } from '../utils/goal-list-query';
import { useGoalListEmptyWhen } from './use-goal-list-empty-when';

const state = vi.hoisted(() => ({ params: new URLSearchParams() }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => state.params,
  usePathname: () => '/en/goals',
  useRouter: () => ({ refresh: vi.fn() }),
}));

const fetchMock = vi.fn<typeof fetch>();
let client: QueryClient;
const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const EMPTY: GoalListPage = { items: [], nextCursor: null };
const ROW = {
  id: 'g-1',
  name: 'Run',
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 0,
  project: { name: 'Plan', archived: false },
} as const;
const body = (page: GoalListPage) => new Response(JSON.stringify(page), { status: 200 });

const seed = (filters: GoalListFilters, page: GoalListPage) =>
  client.setQueryData(goalListQueryKey(filters), { pages: [page], pageParams: [null] });
const render = (filters: GoalListFilters) =>
  renderHook(() => useGoalListEmptyWhen(filters), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>
        <TestProviders>{children}</TestProviders>
      </QueryClientProvider>
    ),
  });

beforeEach(() => {
  state.params = new URLSearchParams('view=all');
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  fetchMock.mockReset().mockImplementation(async () => body(EMPTY));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useGoalListEmptyWhen', () => {
  it('is true for the list key filters, a loaded first page and no rows (AC-3, AC-6)', () => {
    seed({ view: 'all' }, EMPTY);

    expect(render({ view: 'all' }).result.current).toBe(true);
  });

  it('makes no request of its own on mount after the list loaded the page by fetch (AC-6)', async () => {
    await client.fetchInfiniteQuery(goalListQueryOptions({ view: 'all' }, () => false));
    fetchMock.mockClear();

    expect(render({ view: 'all' }).result.current).toBe(true);

    await new Promise((done) => setTimeout(done, 20));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('is false while the first page of the key is not loaded, and starts no request (AC-3)', async () => {
    expect(render({ view: 'all' }).result.current).toBe(false);

    await new Promise((done) => setTimeout(done, 20));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('is false when the first page has rows (AC-6)', () => {
    seed({ view: 'all' }, { items: [ROW], nextCursor: null });

    expect(render({ view: 'all' }).result.current).toBe(false);
  });

  it('is false when the slot was built for other filters than the list key, even if that key is empty (AC-3)', () => {
    seed({ view: 'all' }, EMPTY);

    expect(render({ view: 'archived' }).result.current).toBe(false);
  });

  it('is false for rows of another key shown as placeholder: only the current key counts (AC-3)', () => {
    seed({ view: 'archived' }, EMPTY);

    expect(render({ view: 'all' }).result.current).toBe(false);
  });

  it('is false when the key holds an error after a failed refetch (AC-8)', async () => {
    seed({ view: 'all' }, EMPTY);
    fetchMock.mockImplementation(async () => new Response(null, { status: 500 }));
    await client
      .fetchInfiniteQuery(goalListQueryOptions({ view: 'all' }, () => false))
      .catch(() => undefined);

    expect(render({ view: 'all' }).result.current).toBe(false);
  });

  it.each([
    ['an uppercase Project id in the URL', `view=active&projectId=${ID.toUpperCase()}`, ID],
    ['a Project id the Workspace does not know', 'view=active&projectId=' + ID, ID],
  ])('compares the schema-parsed URL filters, so %s matches (F11)', (_name, query, projectId) => {
    state.params = new URLSearchParams(query);
    seed({ view: 'active', projectId }, EMPTY);

    expect(render({ view: 'active', projectId }).result.current).toBe(true);
  });
});

describe('useGoalListEmptyWhen background re-read (US-05-15-web AC-4, AC-5)', () => {
  const FILTERS: GoalListFilters = { view: 'all' };
  const fail = () => fetchMock.mockImplementation(async () => new Response(null, { status: 500 }));

  /** The list's own active query, the listener of the layout and a mutation of the tab. */
  function renderReread() {
    return renderHook(
      () => {
        const keyFilters = goalListKeyFilters(state.params);
        useInfiniteQuery(goalListQueryOptions(keyFilters, () => false));
        const mutation = useMutation({
          mutationFn: async () => {},
          onSuccess: () => client.invalidateQueries({ queryKey: goalListQueryKey(FILTERS) }),
        });
        return { isEmpty: useGoalListEmptyWhen(FILTERS), mutation };
      },
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <QueryClientProvider client={client}>
            <TestProviders>
              <PageRereadListener />
              {children}
            </TestProviders>
          </QueryClientProvider>
        ),
      },
    );
  }
  const returnToTab = () => act(() => void window.dispatchEvent(new Event('focus')));
  afterEach(() => {
    dropAllMarks();
  });

  it('stays true over an empty first page when the refetch of a return fails (AC-4)', async () => {
    const { result } = renderReread();
    await waitFor(() => expect(result.current.isEmpty).toBe(true));
    fail();

    returnToTab();

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await act(async () => {});
    expect(result.current.isEmpty).toBe(true);
  });

  it('stays true through two failed returns in a row (AC-4)', async () => {
    const { result } = renderReread();
    await waitFor(() => expect(result.current.isEmpty).toBe(true));
    fail();

    returnToTab();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await act(async () => {});
    returnToTab();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    await act(async () => {});

    expect(result.current.isEmpty).toBe(true);
  });

  it("is false when a refetch fails after the tab's own mutation (AC-5)", async () => {
    const { result } = renderReread();
    await waitFor(() => expect(result.current.isEmpty).toBe(true));
    fail();

    await act(async () => result.current.mutation.mutate());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.isEmpty).toBe(false));
  });
});
