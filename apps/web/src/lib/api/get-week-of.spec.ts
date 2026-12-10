// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { getWeekOf } from './get-week-of';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const week = { weekStart: '2026-11-30', weekEnd: '2026-12-06' };
const DATE = '2026-12-03';

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  liveToken.mockReset().mockResolvedValue({ ok: true, data: 'ACCESS' });
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'log');
  vi.spyOn(console, 'error');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('getWeekOf (US-04-19-web AC-6, US-04-02-api AC-2, AC-3, AC-5)', () => {
  it('returns the week of the api for the date, dropping other keys (AC-6)', async () => {
    fetchMock.mockResolvedValue(json({ ...week, extra: 1 }));

    expect(await getWeekOf(DATE)).toEqual({ ok: true, data: week });
  });

  it('sends GET /api/v1/weeks/of?date= with a Bearer token, no-store, a 5000 ms timeout and no body (AC-6)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock.mockResolvedValue(json(week));

    await getWeekOf(DATE);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/weeks/of?date=2026-12-03');
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    expect(init.body).toBeUndefined();
    expect(timeout).toHaveBeenCalledWith(5000);
  });

  it('URL-encodes the date so it cannot add a parameter (AC-6)', async () => {
    fetchMock.mockResolvedValue(json(week));

    await getWeekOf('2026-12-03&x=1');

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(new URL(url).searchParams.get('date')).toBe('2026-12-03&x=1');
    expect([...new URL(url).searchParams.keys()]).toEqual(['date']);
  });

  it.each(['session_missing', 'session_expired'])(
    'passes the token failure %s through without calling the api (AC-6)',
    async (code) => {
      const failure = { ok: false as const, status: 401, error: { code } };
      liveToken.mockResolvedValue(failure);

      expect(await getWeekOf(DATE)).toEqual(failure);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
  ])('maps an api %i %s unchanged (AC-6)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    expect(await getWeekOf(DATE)).toEqual({ ok: false, status, error: { code } });
  });

  it('maps a 400 validation_failed on date to the field error (AC-6)', async () => {
    fetchMock.mockResolvedValue(
      json({ code: 'validation_failed', fieldErrors: { date: ['calendar_date'] } }, 400),
    );

    expect(await getWeekOf(DATE)).toEqual({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors: { date: ['calendar_date'] } },
    });
  });

  it.each([
    ['500 internal_error', 500, { code: 'internal_error' }],
    ['403', 403, { code: 'forbidden' }],
    ['429', 429, { code: 'rate_limited' }],
    ['400 without a code', 400, {}],
    [
      '400 with a field outside date',
      400,
      { code: 'validation_failed', fieldErrors: { x: ['y'] } },
    ],
  ])('returns unexpected for an api %s (AC-6)', async (_name, status, body) => {
    fetchMock.mockResolvedValue(json(body, status));

    expect(await getWeekOf(DATE)).toMatchObject(unexpected);
  });

  it.each([
    ['a missing weekStart', { weekEnd: week.weekEnd }],
    ['a missing weekEnd', { weekStart: week.weekStart }],
    ['a number field', { ...week, weekStart: 20261130 }],
    ['a null field', { ...week, weekEnd: null }],
    ['a date without zero padding', { ...week, weekStart: '2026-1-5' }],
    ['a date with a time', { ...week, weekStart: '2026-11-30T00:00' }],
    ['a date with a trailing newline', { ...week, weekEnd: '2026-12-06\n' }],
    ['an empty date', { ...week, weekEnd: '' }],
    ['a JSON array body', []],
    ['a JSON null body', null],
    ['a JSON string body', '2026-11-30'],
  ])('returns unexpected for a 200 with %s (AC-6)', async (_name, body) => {
    fetchMock.mockResolvedValue(json(body));

    expect(await getWeekOf(DATE)).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-6)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await getWeekOf(DATE)).toMatchObject(unexpected);
  });

  it.each([
    ['a network failure', new Error('network')],
    ['a timeout', new DOMException('slow', 'TimeoutError')],
  ])('returns unexpected, does not throw and does not retry on %s (AC-6)', async (_n, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await getWeekOf(DATE)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-6)', async () => {
    fetchMock.mockResolvedValueOnce(json(week)).mockRejectedValueOnce(new Error('x'));

    await getWeekOf(DATE);
    await getWeekOf(DATE);

    expect(console.log).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});
