import { CONTRIBUTION_DAY_TOTAL_QUERY_KEY, CONTRIBUTIONS_QUERY_KEY } from '../constants';
import { contributionDayTotalQueryOptions } from './contribution-day-total-query';

const fetchMock = vi.fn<typeof fetch>();
const reply = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
const run = (date = '2026-12-10', excludeId?: string) =>
  (contributionDayTotalQueryOptions(date, excludeId).queryFn as () => Promise<unknown>)();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('contributionDayTotalQueryOptions (US-04-10-web AC-1, AC-5, AC-6)', () => {
  it('keys the read by the Date under the Contributions prefix, outside list and total (AC-1, AC-6)', () => {
    const { queryKey } = contributionDayTotalQueryOptions('2026-12-10');

    expect(CONTRIBUTION_DAY_TOTAL_QUERY_KEY).toEqual(['contributions', 'day-total']);
    expect(queryKey).toEqual(['contributions', 'day-total', '2026-12-10']);
    expect(queryKey.slice(0, CONTRIBUTIONS_QUERY_KEY.length)).toEqual([...CONTRIBUTIONS_QUERY_KEY]);
    expect(queryKey[1]).not.toBe('list');
    expect(queryKey[1]).not.toBe('total');
  });

  it('is enabled for a Date and disabled for an empty one, which the BFF would read as this week (AC-1)', () => {
    expect(contributionDayTotalQueryOptions('2026-12-10').enabled).toBe(true);
    expect(contributionDayTotalQueryOptions('').enabled).toBe(false);
  });

  it('requests that one day only, as from and to (AC-1)', async () => {
    reply(200, { totalMinutes: 90, count: 2 });

    const outcome = await run('2026-12-09');

    const url = new URL(fetchMock.mock.calls[0]?.[0] as string, 'http://localhost');
    expect(url.pathname).toBe('/api/contributions/total');
    expect([...url.searchParams.entries()].sort()).toEqual([
      ['from', '2026-12-09'],
      ['to', '2026-12-09'],
    ]);
    expect(outcome).toEqual({ kind: 'total', total: { totalMinutes: 90, count: 2 } });
  });

  it.each([
    ['a 401 session_expired', () => reply(401, { code: 'session_expired' })],
    ['a 401 session_invalid', () => reply(401, { code: 'session_invalid' })],
    ['a 401 session_missing', () => reply(401, { code: 'session_missing' })],
    ['a 400', () => reply(400, { code: 'validation_failed' })],
    ['a 500', () => reply(500, { code: 'unexpected' })],
    ['a malformed 200', () => reply(200, { totalMinutes: 'x' })],
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('network'))],
  ])('answers failed and never throws on %s (AC-5)', async (_name, arrange) => {
    arrange();

    await expect(run()).resolves.toEqual({ kind: 'failed' });
  });
});

describe('contributionDayTotalQueryOptions with excludeId (US-04-18-web AC-1, AC-2)', () => {
  const ENTRY = '0f8fad5b-d9cb-469f-a165-70867728950e';

  it('keeps the key of the Add dialog unchanged without excludeId (AC-2)', () => {
    expect(contributionDayTotalQueryOptions('2026-12-10').queryKey).toEqual([
      'contributions',
      'day-total',
      '2026-12-10',
    ]);
  });

  it('gives the Edit read its own key under the day-total prefix, so Add cache is never reused (AC-2)', () => {
    const add = contributionDayTotalQueryOptions('2026-12-10').queryKey;
    const edit = contributionDayTotalQueryOptions('2026-12-10', ENTRY).queryKey;

    expect(edit).not.toEqual(add);
    expect(edit.slice(0, CONTRIBUTION_DAY_TOTAL_QUERY_KEY.length)).toEqual([
      ...CONTRIBUTION_DAY_TOTAL_QUERY_KEY,
    ]);
    expect(edit).toContain('2026-12-10');
    expect(edit).toContain(ENTRY);
  });

  it('keys two entries of one Date apart (AC-2)', () => {
    const other = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

    expect(contributionDayTotalQueryOptions('2026-12-10', ENTRY).queryKey).not.toEqual(
      contributionDayTotalQueryOptions('2026-12-10', other).queryKey,
    );
  });

  it('requests that one day with excludeId (AC-1)', async () => {
    reply(200, { totalMinutes: 90, count: 2 });

    await run('2026-12-09', ENTRY);

    const url = new URL(fetchMock.mock.calls[0]?.[0] as string, 'http://localhost');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      from: '2026-12-09',
      to: '2026-12-09',
      excludeId: ENTRY,
    });
  });

  it('does not send excludeId when none is given (AC-2)', async () => {
    reply(200, { totalMinutes: 90, count: 2 });

    await run('2026-12-09');

    const url = new URL(fetchMock.mock.calls[0]?.[0] as string, 'http://localhost');
    expect(url.searchParams.has('excludeId')).toBe(false);
  });

  it('stays disabled for an empty Date and never redirects on a 401 (AC-1, AC-3)', async () => {
    expect(contributionDayTotalQueryOptions('', ENTRY).enabled).toBe(false);
    reply(401, { code: 'session_expired' });

    await expect(run('2026-12-10', ENTRY)).resolves.toEqual({ kind: 'failed' });
  });
});
