// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { getWeekPlanningState } from './get-week-planning-state';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const WEEK = '2026-11-23';
const body = {
  weekStart: '2026-11-23',
  weekEnd: '2026-11-29',
  kind: 'current',
  finalized: false,
  plannable: true,
  reviewable: false,
  currentWeekStart: '2026-11-23',
  lastPlannableWeekStart: '2026-12-21',
  lastPlannableWeekEnd: '2026-12-27',
  previousWeekStart: '2026-11-16',
  nextWeekStart: '2026-11-30',
  timeZone: 'Europe/Kyiv',
};
const mapped = Object.fromEntries(Object.entries(body).filter(([key]) => key !== 'timeZone'));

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

describe('getWeekPlanningState (US-06-19-web AC-1, AC-7; US-06-18-api AC-1)', () => {
  it('returns the planning state of the api without the time zone (AC-1)', async () => {
    fetchMock.mockResolvedValue(json({ ...body, extra: 1 }));

    expect(await getWeekPlanningState(WEEK)).toEqual({ ok: true, data: mapped });
  });

  it.each([
    ['both neighbours', { previousWeekStart: null, nextWeekStart: null }],
    ['the previous one', { previousWeekStart: null }],
    ['the next one', { nextWeekStart: null }],
  ])('keeps null for %s (AC-1, AC-3)', async (_name, patch) => {
    fetchMock.mockResolvedValue(json({ ...body, ...patch }));

    expect(await getWeekPlanningState(WEEK)).toEqual({ ok: true, data: { ...mapped, ...patch } });
  });

  it.each(['current', 'past', 'future'])('accepts the kind %s (AC-1)', async (kind) => {
    fetchMock.mockResolvedValue(json({ ...body, kind }));

    expect(await getWeekPlanningState(WEEK)).toMatchObject({ ok: true, data: { kind } });
  });

  it.each([true, false])('carries reviewable %s as the api gave it (AC-3)', async (reviewable) => {
    fetchMock.mockResolvedValue(json({ ...body, reviewable }));

    expect(await getWeekPlanningState(WEEK)).toMatchObject({ ok: true, data: { reviewable } });
  });

  it('sends GET /api/v1/focus/planning-state?week= with a Bearer token, no-store, a 5000 ms timeout and no body (AC-1)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock.mockResolvedValue(json(body));

    await getWeekPlanningState(WEEK);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/focus/planning-state?week=2026-11-23');
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    expect(init.body).toBeUndefined();
    expect(timeout).toHaveBeenCalledWith(5000);
  });

  it('URL-encodes the week so it cannot add a parameter (AC-1)', async () => {
    fetchMock.mockResolvedValue(json(body));

    await getWeekPlanningState('2026-11-23&x=1');

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(new URL(url).searchParams.get('week')).toBe('2026-11-23&x=1');
    expect([...new URL(url).searchParams.keys()]).toEqual(['week']);
  });

  it.each(['session_missing', 'session_expired'])(
    'passes the token failure %s through without calling the api (AC-7)',
    async (code) => {
      const failure = { ok: false as const, status: 401, error: { code } };
      liveToken.mockResolvedValue(failure);

      expect(await getWeekPlanningState(WEEK)).toEqual(failure);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
  ])('maps an api %i %s unchanged (AC-7)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    expect(await getWeekPlanningState(WEEK)).toEqual({ ok: false, status, error: { code } });
  });

  it.each(['calendar_date', 'monday'])(
    'maps a 400 validation_failed on week with %s to the field error (AC-2)',
    async (code) => {
      fetchMock.mockResolvedValue(
        json({ code: 'validation_failed', fieldErrors: { week: [code] } }, 400),
      );

      expect(await getWeekPlanningState(WEEK)).toEqual({
        ok: false,
        status: 400,
        error: { code: 'validation_failed', fieldErrors: { week: [code] } },
      });
    },
  );

  it.each([
    ['500 internal_error', 500, { code: 'internal_error' }],
    ['403', 403, { code: 'forbidden' }],
    ['429', 429, { code: 'rate_limited' }],
    ['400 without a code', 400, {}],
    [
      '400 with a field outside week',
      400,
      { code: 'validation_failed', fieldErrors: { x: ['y'] } },
    ],
  ])('returns unexpected for an api %s (AC-7)', async (_name, status, payload) => {
    fetchMock.mockResolvedValue(json(payload, status));

    expect(await getWeekPlanningState(WEEK)).toMatchObject(unexpected);
  });

  it.each([
    ['a missing weekStart', { weekStart: undefined }],
    ['a missing lastPlannableWeekEnd', { lastPlannableWeekEnd: undefined }],
    ['a missing nextWeekStart', { nextWeekStart: undefined }],
    ['a missing previousWeekStart', { previousWeekStart: undefined }],
    ['a number date', { weekStart: 20261123 }],
    ['a date without zero padding', { weekEnd: '2026-11-9' }],
    ['a date with a trailing newline', { currentWeekStart: '2026-11-23\n' }],
    ['a neighbour that is no date', { nextWeekStart: 'soon' }],
    ['a neighbour that is a number', { previousWeekStart: 5 }],
    ['an unknown kind', { kind: 'beyond' }],
    ['a missing kind', { kind: undefined }],
    ['a string finalized', { finalized: 'false' }],
    ['a missing plannable', { plannable: undefined }],
    ['a null plannable', { plannable: null }],
    ['a missing reviewable', { reviewable: undefined }],
    ['a null reviewable', { reviewable: null }],
    ['a string reviewable', { reviewable: 'true' }],
  ])('returns unexpected for a 200 with %s (AC-7)', async (_name, patch) => {
    fetchMock.mockResolvedValue(json({ ...body, ...patch }));

    expect(await getWeekPlanningState(WEEK)).toMatchObject(unexpected);
  });

  it.each([
    ['a JSON array body', []],
    ['a JSON null body', null],
    ['a JSON string body', '2026-11-23'],
  ])('returns unexpected for %s (AC-7)', async (_name, payload) => {
    fetchMock.mockResolvedValue(json(payload));

    expect(await getWeekPlanningState(WEEK)).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-7)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await getWeekPlanningState(WEEK)).toMatchObject(unexpected);
  });

  it.each([
    ['a network failure', new Error('network')],
    ['a timeout', new DOMException('slow', 'TimeoutError')],
  ])('returns unexpected, does not throw and does not retry on %s (AC-7)', async (_n, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await getWeekPlanningState(WEEK)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-7)', async () => {
    fetchMock.mockResolvedValueOnce(json(body)).mockRejectedValueOnce(new Error('x'));

    await getWeekPlanningState(WEEK);
    await getWeekPlanningState(WEEK);

    expect(console.log).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});
