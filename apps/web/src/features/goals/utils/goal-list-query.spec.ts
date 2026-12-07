import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
import type { GoalListFilters } from '../types';
import { GoalListReadError, goalListQueryKey, goalListQueryOptions } from './goal-list-query';

const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();
const FILTERS: GoalListFilters = { view: 'archived', status: 'completed' };
const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );

beforeEach(() => {
  fetchMock.mockReset();
  redirectIfEnded.mockReset().mockReturnValue(false);
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const run = (pageParam: string | null = null) =>
  (goalListQueryOptions(FILTERS, redirectIfEnded).queryFn as (c: unknown) => Promise<unknown>)({
    pageParam,
    queryKey: goalListQueryKey(FILTERS),
    signal: new AbortController().signal,
    direction: 'forward',
  });

describe('goalListQueryKey', () => {
  it('is the list prefix followed by the schema-parsed filters (AC-3)', () => {
    expect(goalListQueryKey(FILTERS)).toEqual([...GOAL_LIST_QUERY_KEY, FILTERS]);
  });

  it('gives each filter set its own key (AC-3)', () => {
    expect(goalListQueryKey({ view: 'active' })).not.toEqual(goalListQueryKey(FILTERS));
  });
});

describe('goalListQueryOptions', () => {
  it('starts without a cursor and keys by the filters (AC-2, AC-3)', () => {
    const options = goalListQueryOptions(FILTERS, redirectIfEnded);

    expect(options.initialPageParam).toBeNull();
    expect(options.queryKey).toEqual(goalListQueryKey(FILTERS));
  });

  it('asks for the page after nextCursor, and for none after the last page (AC-2)', () => {
    const { getNextPageParam } = goalListQueryOptions(FILTERS, redirectIfEnded);
    const next = getNextPageParam as (last: unknown) => unknown;

    expect(next({ items: [], nextCursor: 'CUR-2' })).toBe('CUR-2');
    expect(next({ items: [], nextCursor: null })).toBeNull();
  });

  it('resolves the page and sends the page param as the cursor (AC-2)', async () => {
    const page = { items: [], nextCursor: 'CUR-3' };
    reply(200, page);

    await expect(run('CUR-2')).resolves.toEqual(page);
    expect(
      new URL((fetchMock.mock.calls[0] as [string])[0], 'http://x').searchParams.get('cursor'),
    ).toBe('CUR-2');
  });

  it('throws a session_ended read error when the session ended (AC-5)', async () => {
    reply(401, { code: 'session_expired' });
    redirectIfEnded.mockReturnValue(true);

    const error = await run().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(GoalListReadError);
    expect(error).toMatchObject({ kind: 'session_ended' });
  });

  it.each([
    ['a 500', () => reply(500, { code: 'unexpected' })],
    ['a 400', () => reply(400, { code: 'validation_failed' })],
    ['a network failure', () => fetchMock.mockRejectedValue(new TypeError('network'))],
  ])('throws a failed read error for %s (AC-4, AC-8)', async (_name, arrange) => {
    arrange();

    const error = await run().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(GoalListReadError);
    expect(error).toMatchObject({ kind: 'failed' });
  });
});
