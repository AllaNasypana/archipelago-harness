import { CONTRIBUTION_LATEST_QUERY_KEY, CONTRIBUTIONS_QUERY_KEY } from '../constants';
import {
  latestContributionsQueryKey,
  latestContributionsQueryOptions,
} from './latest-contributions-query';

const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();
const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
const GOAL = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const FILTERS = { goalId: GOAL, to: '2026-11-28' };
const options = () => latestContributionsQueryOptions(FILTERS, redirectIfEnded);
const run = () => (options().queryFn as () => Promise<unknown>)();

beforeEach(() => {
  fetchMock.mockReset();
  redirectIfEnded.mockReset().mockReturnValue(false);
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('latestContributionsQueryOptions (US-04-11-web AC-4, AC-6, ADR-019)', () => {
  it('keys the read under the Contributions prefix, outside list and total, with the filters (AC-4)', () => {
    const { queryKey } = options();

    expect(CONTRIBUTION_LATEST_QUERY_KEY).toEqual(['contributions', 'latest']);
    expect(queryKey).toEqual(['contributions', 'latest', FILTERS]);
    expect(queryKey.slice(0, CONTRIBUTIONS_QUERY_KEY.length)).toEqual([...CONTRIBUTIONS_QUERY_KEY]);
    expect(queryKey[1]).not.toBe('list');
    expect(queryKey[1]).not.toBe('total');
  });

  it('builds the key of the options with latestContributionsQueryKey (US-05-18-web AC-4)', () => {
    expect(latestContributionsQueryKey(FILTERS)).toEqual(options().queryKey);
    expect(latestContributionsQueryKey(FILTERS)).toEqual([
      ...CONTRIBUTION_LATEST_QUERY_KEY,
      FILTERS,
    ]);
  });

  it('returns the items as data (AC-1)', async () => {
    const items = [
      {
        id: 'c-1',
        date: '2026-11-23',
        durationMinutes: 90,
        note: null,
        version: 2,
        weekFinalized: false,
        goal: { id: 'g-1', name: 'Run', archived: false, completed: false },
        project: { id: 'p-1', name: 'Health Plan', archived: false },
      },
    ];
    reply(200, { items });

    await expect(run()).resolves.toEqual({ kind: 'items', items });
  });

  it('returns a failed read as data, not a rejection, so the Error survives a refetch (AC-4)', async () => {
    reply(500, { code: 'unexpected' });

    await expect(run()).resolves.toEqual({ kind: 'failed' });
  });

  it('throws only when the session ended (AC-6)', async () => {
    reply(401, { code: 'session_expired' });
    redirectIfEnded.mockReturnValue(true);

    await expect(run()).rejects.toThrow();
  });
});
