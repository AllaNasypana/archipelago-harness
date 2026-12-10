import { CONTRIBUTION_TOTAL_QUERY_KEY, CONTRIBUTIONS_QUERY_KEY } from '../constants';
import {
  contributionTotalQueryKey,
  contributionTotalQueryOptions,
} from './contribution-total-query';

const fetchMock = vi.fn<typeof fetch>();
const redirectIfEnded = vi.fn<(body: unknown) => boolean>();
const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
const run = (filters = {}) =>
  (contributionTotalQueryOptions(filters, redirectIfEnded).queryFn as () => Promise<unknown>)();

beforeEach(() => {
  fetchMock.mockReset();
  redirectIfEnded.mockReset().mockReturnValue(false);
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('contributionTotalQueryKey (US-04-06-web AC-4)', () => {
  it('lies under the Contributions prefix, outside the list prefix, and holds the filters (AC-4)', () => {
    const filters = { from: '2026-11-09', goalId: '7c9e6679-7425-40de-944b-e07fc1f90ae7' };

    const key = contributionTotalQueryKey(filters);

    expect(CONTRIBUTION_TOTAL_QUERY_KEY).toEqual(['contributions', 'total']);
    expect(key).toEqual(['contributions', 'total', filters]);
    expect(key.slice(0, CONTRIBUTIONS_QUERY_KEY.length)).toEqual([...CONTRIBUTIONS_QUERY_KEY]);
    expect(key[1]).not.toBe('list');
  });
});

describe('contributionTotalQueryOptions (US-04-06-web AC-3, AC-4, AC-5)', () => {
  it('is enabled for no date, a lone date, equal dates and an ordered pair (AC-3)', () => {
    for (const filters of [
      {},
      { to: '2026-11-28' },
      { from: '2026-11-28' },
      { from: '2026-11-28', to: '2026-11-28' },
      { from: '2026-11-09', to: '2026-11-28' },
    ]) {
      expect(contributionTotalQueryOptions(filters, redirectIfEnded).enabled).toBe(true);
    }
  });

  it('is disabled for a reversed pair (AC-3)', () => {
    const options = contributionTotalQueryOptions(
      { from: '2026-11-28', to: '2026-11-09' },
      redirectIfEnded,
    );

    expect(options.enabled).toBe(false);
  });

  it('carries the key of the filters (AC-4)', () => {
    const filters = { to: '2026-11-28' };

    expect(contributionTotalQueryOptions(filters, redirectIfEnded).queryKey).toEqual(
      contributionTotalQueryKey(filters),
    );
  });

  it('returns the total as data (D1, AC-1)', async () => {
    reply(200, { totalMinutes: 150, count: 3 });

    await expect(run()).resolves.toEqual({
      kind: 'total',
      total: { totalMinutes: 150, count: 3 },
    });
  });

  it('returns a failed read as data, not a rejection, so the state survives a refetch (D1, AC-5)', async () => {
    reply(500, { code: 'unexpected' });

    await expect(run()).resolves.toEqual({ kind: 'failed' });
  });

  it('throws only when the session ended (D1, AC-5)', async () => {
    reply(401, { code: 'session_expired' });
    redirectIfEnded.mockReturnValue(true);

    await expect(run()).rejects.toThrow();
  });
});
