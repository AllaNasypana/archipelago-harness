// @vitest-environment node
import { getDashboard } from './get-dashboard';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const shares = { focus: 60, focusMinutes: 60, unplanned: 40, unplannedMinutes: 40 };
const version = (patch: object = {}) => ({
  version: 2,
  ...shares,
  goals: [],
  unplannedGoals: [],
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
  trackedMinutes: 100,
  current: shares,
  ...patch,
});
const noTime = { focus: null, focusMinutes: 0, unplanned: null, unplannedMinutes: 0 };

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
      fetchMock.mockResolvedValue(json(body({ period })));

      expect(await getDashboard(period)).toEqual({ ok: true, data: mapped({ period }) });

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
    ['both versions null', { original: null, current: null }, { current: null }],
    [
      'a plan without time',
      { trackedMinutes: 0, current: version(noTime) },
      { trackedMinutes: 0, current: noTime },
    ],
  ])('accepts %s (AC-3)', async (_name, patch, expected) => {
    fetchMock.mockResolvedValue(json(body(patch)));

    expect(await getDashboard('current')).toEqual({ ok: true, data: mapped(expected) });
  });

  it('returns only the listed fields, with the shares unrounded (AC-2)', async () => {
    const current = version({ focus: 100 / 3, unplanned: 200 / 3 });
    fetchMock.mockResolvedValue(json(body({ current, extra: 1 })));

    const result = await getDashboard('current');

    expect(result).toStrictEqual({
      ok: true,
      data: mapped({ current: { ...shares, focus: 100 / 3, unplanned: 200 / 3 } }),
    });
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
