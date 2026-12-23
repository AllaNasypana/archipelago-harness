// @vitest-environment node
import { getDashboard } from './get-dashboard';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const shares = { focus: 60, focusMinutes: 60, unplanned: 40, unplannedMinutes: 40 };
const goal = {
  goalId: 'goal-1',
  name: 'Read books',
  completed: false,
  archived: false,
  project: { name: 'Learning', archived: false },
  minutes: 60,
  actual: 60,
};
const stats = { priority: 'P1', progress: 20, allTimeMinutes: 500 };
const plannedRow = { ...goal, ...stats, plannedAttention: 100, deviation: -40 };
const outsideRow = { ...goal, goalId: 'goal-9', name: 'Walk the dog', minutes: 40, actual: 40 };
/** A row as the api sends it, with a field the page drops. */
const apiRow = <T extends { project: { name: string; archived: boolean } }>(row: T) => ({
  ...row,
  project: { id: 'project-1', ...row.project },
});
const version = (patch: object = {}) => ({
  version: 2,
  ...shares,
  goals: [apiRow(plannedRow)],
  unplannedGoals: [apiRow(outsideRow)],
  insights: [],
  ...patch,
});
const mappedVersion = (patch: object = {}) => ({
  version: 2,
  ...shares,
  goals: [plannedRow],
  unplannedGoals: [outsideRow],
  insights: [],
  ...patch,
});
const body = (patch: object = {}) => ({
  period: 'current',
  weekStart: '2026-11-23',
  weekEnd: '2026-11-29',
  finalization: null,
  trackedMinutes: 100,
  original: version({ version: 1 }),
  current: version(),
  ...patch,
});
const mapped = (patch: object = {}) => ({
  period: 'current',
  weekStart: '2026-11-23',
  weekEnd: '2026-11-29',
  finalization: null,
  trackedMinutes: 100,
  original: mappedVersion({ version: 1 }),
  current: mappedVersion(),
  ...patch,
});
const noTime = { focus: null, focusMinutes: 0, unplanned: null, unplannedMinutes: 0 };
const idle = { ...goal, minutes: 0, actual: null };
const idleRow = { ...idle, ...stats, plannedAttention: 100, deviation: null };
const idleVersion = { ...noTime, goals: [apiRow(idleRow)], unplannedGoals: [] };
const idleMapped = { ...noTime, goals: [idleRow], unplannedGoals: [] };
const badRows = (patch: object) => version({ goals: [{ ...apiRow(plannedRow), ...patch }] });

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  liveToken.mockReset().mockResolvedValue({ ok: true, data: 'ACCESS' });
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('getDashboard', () => {
  it.each(['current', 'previous'] as const)(
    'asks for the %s period with a Bearer token, no-store and a 5000 ms timeout (AC-1)',
    async (period) => {
      const timeout = vi.spyOn(AbortSignal, 'timeout');
      const patch = { period, finalization: period === 'previous' ? 'not_finalized' : null };
      fetchMock.mockResolvedValue(json(body(patch)));

      expect(await getDashboard(period)).toEqual({ ok: true, data: mapped(patch) });

      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe(`http://localhost:3001/api/v1/analytics/dashboard?period=${period}`);
      expect(init.method ?? 'GET').toBe('GET');
      expect(init.cache).toBe('no-store');
      expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
      expect(timeout).toHaveBeenCalledWith(5000);
    },
  );

  it.each([
    ['both versions null', { original: null, current: null }, { original: null, current: null }],
    [
      'a plan without time',
      {
        trackedMinutes: 0,
        original: version({ ...idleVersion, version: 1 }),
        current: version(idleVersion),
      },
      {
        trackedMinutes: 0,
        original: mappedVersion({ ...idleMapped, version: 1 }),
        current: mappedVersion(idleMapped),
      },
    ],
  ])('accepts %s (AC-4)', async (_name, patch, expected) => {
    fetchMock.mockResolvedValue(json(body(patch)));

    expect(await getDashboard('current')).toEqual({ ok: true, data: mapped(expected) });
  });

  const withoutPlan = { original: null, current: null };

  it.each([
    ['current', null],
    ['previous', 'not_finalized'],
    ['previous', 'finalized'],
    ['previous', 'outside_reflection'],
  ] as const)(
    'returns the %s week finalization %s unchanged, with and without a plan (US-07-07-web AC-1, AC-2, AC-4)',
    async (period, finalization) => {
      for (const plan of [{}, withoutPlan]) {
        const patch = { period, finalization, ...plan };
        fetchMock.mockResolvedValue(json(body(patch)));

        expect(await getDashboard(period)).toStrictEqual({ ok: true, data: mapped(patch) });
      }
    },
  );

  it.each([
    ['previous', 'a null finalization', null],
    ['previous', 'an unknown finalization', 'locked'],
    ['previous', 'no finalization key', undefined],
    ['current', 'the status not_finalized', 'not_finalized'],
    ['current', 'the status finalized', 'finalized'],
    ['current', 'the status outside_reflection', 'outside_reflection'],
    ['current', 'an unknown finalization', 'locked'],
    ['current', 'no finalization key', undefined],
  ] as const)(
    'returns unexpected for the %s week with %s (US-07-07-web AC-5)',
    async (period, _name, finalization) => {
      // `JSON.stringify` leaves a key with `undefined` out.
      fetchMock.mockResolvedValue(json(body({ period, finalization })));

      expect(await getDashboard(period)).toEqual(unexpected);
    },
  );

  it('returns only the listed fields of both versions, unrounded (AC-1, AC-3)', async () => {
    const thirds = { focus: 100 / 3, unplanned: 200 / 3 };
    const rows = [apiRow({ ...plannedRow, actual: 100 / 3 })];
    fetchMock.mockResolvedValue(
      json(body({ current: version({ ...thirds, goals: rows }), extra: 1 })),
    );

    const result = await getDashboard('current');

    expect(result).toStrictEqual({
      ok: true,
      data: mapped({
        current: mappedVersion({ ...thirds, goals: [{ ...plannedRow, actual: 100 / 3 }] }),
      }),
    });
  });

  it.each([
    ['no progress and no time', { progress: 0, allTimeMinutes: 0, priority: 'P3' }],
    ['full progress', { progress: 100, priority: 'P2' }],
  ])('keeps a Focus row with %s (AC-6)', async (_name, patch) => {
    fetchMock.mockResolvedValue(json(body({ current: badRows(patch) })));

    expect(await getDashboard('current')).toStrictEqual({
      ok: true,
      data: mapped({ current: mappedVersion({ goals: [{ ...plannedRow, ...patch }] }) }),
    });
  });

  it('returns unexpected for a deviation that is not finite (AC-1)', async () => {
    const raw = JSON.stringify(body()).replaceAll('"deviation":-40', '"deviation":1e999');
    fetchMock.mockResolvedValue(new Response(raw));

    expect(await getDashboard('current')).toEqual(unexpected);
  });

  it.each([
    ['another period than asked', { period: 'previous' }],
    ['a start that is no calendar date', { weekStart: '2026-02-30' }],
    ['an end that is no calendar date', { weekEnd: 'Sunday' }],
    ['negative tracked minutes', { trackedMinutes: -1 }],
    ['fractional focus minutes', { current: version({ focusMinutes: 1.5 }) }],
    ['negative unplanned minutes', { current: version({ unplannedMinutes: -1 }) }],
    ['a null share with tracked time', { current: version({ focus: null }) }],
    ['a share that is no number', { current: version({ unplanned: '40' }) }],
    ['a number share without tracked time', { trackedMinutes: 0 }],
    ['a missing current key', { current: undefined }],
    ['a missing original key', { original: undefined }],
    ['an Original that is null beside a Current', { original: null }],
    ['a Current that is null beside an Original', { current: null }],
    ['a missing deviation with tracked time', { current: badRows({ deviation: undefined }) }],
    ['a null deviation with tracked time', { current: badRows({ deviation: null }) }],
    ['a deviation that is no number', { original: badRows({ deviation: '-40' }) }],
    [
      'a number deviation without tracked time',
      {
        trackedMinutes: 0,
        original: version(idleVersion),
        current: version({ ...idleVersion, goals: [apiRow({ ...idleRow, deviation: -100 })] }),
      },
    ],
    ['a bad planned row', { current: badRows({ plannedAttention: 1.5 }) }],
    ['a missing priority', { current: badRows({ priority: undefined }) }],
    ['an unknown priority', { current: badRows({ priority: 'P4' }) }],
    ['a missing progress', { current: badRows({ progress: undefined }) }],
    ['negative progress', { current: badRows({ progress: -1 }) }],
    ['progress above 100', { current: badRows({ progress: 101 }) }],
    ['fractional progress', { current: badRows({ progress: 1.5 }) }],
    ['a missing all-time value', { current: badRows({ allTimeMinutes: undefined }) }],
    ['a negative all-time value', { current: badRows({ allTimeMinutes: -1 }) }],
    ['a fractional all-time value', { original: badRows({ allTimeMinutes: 1.5 }) }],
    ['a bad row of the Original', { original: badRows({ name: 1 }) }],
    ['a bad outside row', { current: version({ unplannedGoals: [{ goalId: 'goal-9' }] }) }],
  ])('returns unexpected for %s (AC-6)', async (_name, patch) => {
    fetchMock.mockResolvedValue(json(body(patch)));

    expect(await getDashboard('current')).toEqual(unexpected);
  });

  it.each(['session_invalid', 'session_expired'])(
    'maps an api 401 %s unchanged (AC-6)',
    async (code) => {
      fetchMock.mockResolvedValue(json({ code }, 401));

      expect(await getDashboard('current')).toEqual({ ok: false, status: 401, error: { code } });
    },
  );

  it.each([
    ['500', () => Promise.resolve(json({ code: 'internal_error' }, 500))],
    ['400', () => Promise.resolve(json({ code: 'validation_failed' }, 400))],
    ['a non-JSON 200', () => Promise.resolve(new Response('<html>'))],
    ['a network failure', () => Promise.reject(new Error('network'))],
  ])('returns unexpected on %s, without a retry (AC-6)', async (_name, answer) => {
    fetchMock.mockImplementation(answer);

    expect(await getDashboard('current')).toEqual(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(['session_missing', 'session_expired'])(
    'passes the token failure %s through without calling the api (AC-6)',
    async (code) => {
      const failure = { ok: false as const, status: 401, error: { code } };
      liveToken.mockResolvedValue(failure);

      expect(await getDashboard('current')).toEqual(failure);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );
});

const missing = { kind: 'missing_activity' };
const underallocated = { kind: 'underallocated_plan', unallocated: 0 };
const unplannedShare = { kind: 'unplanned_attention', unplanned: 100 / 3 };
const deviated = {
  kind: 'deviation',
  goalId: 'goal-1',
  plannedAttention: 100,
  actual: 100 / 3,
  deviation: 100 / 3 - 100,
};
const named = { ...deviated, goalName: 'Read books' };
const otherRow = { ...plannedRow, goalId: 'goal-2', name: 'Ship the app' };

describe('getDashboard insights (US-07-05-web AC-1)', () => {
  it('keeps both versions in the order given, only the accepted fields, with names (AC-1)', async () => {
    const sent = [deviated, unplannedShare, underallocated, missing].map((item) => ({
      ...item,
      extra: 1,
    }));
    const kept = [named, unplannedShare, underallocated, missing];
    fetchMock.mockResolvedValue(
      json(
        body({
          original: version({ version: 1, insights: [...sent].reverse() }),
          current: version({ insights: sent }),
        }),
      ),
    );

    expect(await getDashboard('current')).toStrictEqual({
      ok: true,
      data: mapped({
        original: mappedVersion({ version: 1, insights: [...kept].reverse() }),
        current: mappedVersion({ insights: kept }),
      }),
    });
  });

  const withInsight = (item: unknown) => ({ current: version({ insights: [item] }) });

  it.each([
    ['missing insights', { current: version({ insights: undefined }) }],
    ['missing insights of the Original', { original: version({ insights: undefined }) }],
    ['insights that are no array', { current: version({ insights: {} }) }],
    ['an insight that is no object', withInsight(null)],
    ['an unknown kind', withInsight({ kind: 'score' })],
    ['no unallocated', withInsight({ kind: 'underallocated_plan' })],
    ['a text unallocated', withInsight({ ...underallocated, unallocated: '10' })],
    ['a fractional unallocated', withInsight({ ...underallocated, unallocated: 1.5 })],
    ['a negative unallocated', withInsight({ ...underallocated, unallocated: -1 })],
    ['no unplanned', withInsight({ kind: 'unplanned_attention' })],
    ['a text unplanned', withInsight({ ...unplannedShare, unplanned: '40' })],
    ['no goalId', withInsight({ ...deviated, goalId: undefined })],
    ['a number goalId', withInsight({ ...deviated, goalId: 1 })],
    ['an unknown goalId', withInsight({ ...deviated, goalId: 'goal-7' })],
    ['a goalId of an outside Goal', withInsight({ ...deviated, goalId: 'goal-9' })],
    [
      'a goalId found only in the other version',
      {
        original: version({ goals: [apiRow(plannedRow), apiRow(otherRow)] }),
        ...withInsight({ ...deviated, goalId: 'goal-2' }),
      },
    ],
    ['no plannedAttention', withInsight({ ...deviated, plannedAttention: undefined })],
    ['a fractional plannedAttention', withInsight({ ...deviated, plannedAttention: 1.5 })],
    ['a text plannedAttention', withInsight({ ...deviated, plannedAttention: '50' })],
    ['no actual', withInsight({ ...deviated, actual: undefined })],
    ['a text actual', withInsight({ ...deviated, actual: '40' })],
    ['no deviation', withInsight({ ...deviated, deviation: undefined })],
    ['a text deviation', withInsight({ ...deviated, deviation: '-40' })],
  ])('returns unexpected for %s (AC-1)', async (_name, patch) => {
    fetchMock.mockResolvedValue(json(body(patch)));

    expect(await getDashboard('current')).toEqual(unexpected);
  });

  it.each([
    ['unplanned', { ...unplannedShare, unplanned: 12345 }],
    ['actual', { ...deviated, actual: 12345 }],
    ['deviation', { ...deviated, deviation: 12345 }],
  ])('returns unexpected for %s that is not finite (AC-1)', async (_name, item) => {
    const raw = JSON.stringify(body(withInsight(item))).replace('12345', '1e999');
    fetchMock.mockResolvedValue(new Response(raw));

    expect(await getDashboard('current')).toEqual(unexpected);
  });
});
