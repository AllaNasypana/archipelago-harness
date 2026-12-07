import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { TestProviders } from '@/test/render-with-i18n';
import type { GoalListFilters, GoalListPage } from '../types';
import { goalListQueryKey, goalListQueryOptions } from '../utils/goal-list-query';
import { useGoalListEmptyWhen } from './use-goal-list-empty-when';

const state = vi.hoisted(() => ({ params: new URLSearchParams() }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => state.params,
  usePathname: () => '/en/goals',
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
