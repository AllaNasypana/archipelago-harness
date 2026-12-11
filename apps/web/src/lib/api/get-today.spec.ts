// @vitest-environment node
import { getToday } from './get-today';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const week = { today: '2026-12-09', weekStart: '2026-12-07', weekEnd: '2026-12-13' };

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  liveToken.mockReset().mockResolvedValue({ ok: true, data: 'ACCESS' });
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'log');
  vi.spyOn(console, 'error');
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('getToday', () => {
  it('returns the api answer unchanged (AC-1)', async () => {
    fetchMock.mockResolvedValue(json(week));

    expect(await getToday()).toEqual({ ok: true, data: week });
  });

  it('sends GET /api/v1/weeks/today with a Bearer token, no-store, a 5000 ms timeout and no body (AC-1)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock.mockResolvedValue(json(week));

    await getToday();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/weeks/today');
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    expect(init.body).toBeUndefined();
    expect(timeout).toHaveBeenCalledWith(5000);
  });

  it('takes no argument (AC-2)', () => {
    expect(getToday).toHaveLength(0);
  });

  it('returns only the three fields when the body carries extras (AC-1)', async () => {
    fetchMock.mockResolvedValue(json({ ...week, timezone: 'Europe/Kyiv', extra: 1 }));

    expect(await getToday()).toEqual({ ok: true, data: week });
  });

  it("returns the api's dates whatever the server clock says (AC-1)", async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2031-03-04T12:00:00Z'));
    fetchMock.mockResolvedValue(json(week));

    expect(await getToday()).toEqual({ ok: true, data: week });
  });

  it.each(['session_missing', 'session_expired'])(
    'passes the token failure %s through without calling the api (AC-3)',
    async (code) => {
      const failure = { ok: false as const, status: 401, error: { code } };
      liveToken.mockResolvedValue(failure);

      expect(await getToday()).toEqual(failure);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
  ])('maps an api %i %s unchanged (AC-3)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    expect(await getToday()).toEqual({ ok: false, status, error: { code } });
  });

  it.each([
    ['500 internal_error', 500, { code: 'internal_error' }],
    ['403', 403, { code: 'forbidden' }],
    ['429', 429, { code: 'rate_limited' }],
    ['400 without a code', 400, {}],
  ])('returns unexpected for an api %s (AC-4)', async (_name, status, body) => {
    fetchMock.mockResolvedValue(json(body, status));

    expect(await getToday()).toMatchObject(unexpected);
  });

  it.each([
    ['a missing today', { weekStart: week.weekStart, weekEnd: week.weekEnd }],
    ['a missing weekStart', { today: week.today, weekEnd: week.weekEnd }],
    ['a missing weekEnd', { today: week.today, weekStart: week.weekStart }],
    ['a number field', { ...week, today: 20261209 }],
    ['a null field', { ...week, weekEnd: null }],
    ['a date without zero padding', { ...week, today: '2026-1-5' }],
    ['a date with a time', { ...week, today: '2026-01-05T00:00' }],
    ['a date with a trailing space', { ...week, weekStart: '2026-12-07 ' }],
    ['a date with a trailing newline', { ...week, weekEnd: '2026-12-13\n' }],
    ['an empty date', { ...week, today: '' }],
    ['a JSON array body', []],
    ['a JSON null body', null],
    ['a JSON string body', '2026-12-09'],
  ])('returns unexpected for a 200 with %s (AC-4)', async (_name, body) => {
    fetchMock.mockResolvedValue(json(body));

    expect(await getToday()).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-4)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await getToday()).toMatchObject(unexpected);
  });

  it.each([
    ['a network failure', new Error('network')],
    ['a timeout', new DOMException('slow', 'TimeoutError')],
  ])('returns unexpected, does not throw and does not retry on %s (AC-4)', async (_n, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await getToday()).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-4)', async () => {
    fetchMock.mockResolvedValueOnce(json(week)).mockRejectedValueOnce(new Error('x'));

    await getToday();
    await getToday();

    expect(console.log).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});
