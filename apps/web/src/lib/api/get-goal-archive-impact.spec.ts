// @vitest-environment node
import { getGoalArchiveImpact } from './get-goal-archive-impact';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const GOAL = '0f8fad5b-d9cb-469f-a165-70867728950e';
const WEEKS = [
  { weekStart: '2026-11-23', weekEnd: '2026-11-29' },
  { weekStart: '2026-11-30', weekEnd: '2026-12-06' },
];
const nestBody = { weeks: WEEKS };
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const urlOf = () => new URL((fetchMock.mock.calls[0] as [string])[0]);
const initOf = () => (fetchMock.mock.calls[0] as [string, RequestInit])[1];

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  liveToken.mockReset().mockResolvedValue({ ok: true, data: 'ACCESS' });
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('getGoalArchiveImpact adapter request (US-06-21-web AC-1)', () => {
  it('sends GET /api/v1/focus/impact/goal-archive/{goalId} once, no query (AC-1)', async () => {
    fetchMock.mockResolvedValue(json(nestBody));

    await getGoalArchiveImpact(GOAL);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(urlOf().origin + urlOf().pathname).toBe(
      `http://localhost:3001/api/v1/focus/impact/goal-archive/${GOAL}`,
    );
    expect(urlOf().search).toBe('');
    expect(initOf().method).toBe('GET');
  });

  it('encodes the Goal id in the path (AC-1)', async () => {
    fetchMock.mockResolvedValue(json(nestBody));

    await getGoalArchiveImpact('a b/c?d');

    expect((fetchMock.mock.calls[0] as [string])[0]).toContain('/goal-archive/a%20b%2Fc%3Fd');
  });

  it('sends the Bearer token only, no-store and a timeout signal (AC-1)', async () => {
    fetchMock.mockResolvedValue(json(nestBody));

    await getGoalArchiveImpact(GOAL);

    expect(Object.fromEntries(new Headers(initOf().headers))).toEqual({
      authorization: 'Bearer ACCESS',
    });
    expect(initOf().cache).toBe('no-store');
    expect(initOf().signal).toBeInstanceOf(AbortSignal);
  });

  it.each([
    ['absent', { ok: false, status: 401, error: { code: 'session_missing' } }],
    ['ended', { ok: false, status: 401, error: { code: 'session_expired' } }],
  ] as const)('passes a %s session through without calling the api (AC-1)', async (_n, failure) => {
    liveToken.mockResolvedValue(failure);

    await expect(getGoalArchiveImpact(GOAL)).resolves.toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('getGoalArchiveImpact adapter answers (US-06-21-web AC-1)', () => {
  it('returns the Weeks only, in the api order (AC-1)', async () => {
    fetchMock.mockResolvedValue(json({ ...nestBody, extra: true }));

    await expect(getGoalArchiveImpact(GOAL)).resolves.toEqual({ ok: true, data: nestBody });
  });

  it('returns an empty list of Weeks as it is (AC-1)', async () => {
    fetchMock.mockResolvedValue(json({ weeks: [] }));

    await expect(getGoalArchiveImpact(GOAL)).resolves.toEqual({
      ok: true,
      data: { weeks: [] },
    });
  });

  it.each([
    ['a non-object body', 'x'],
    ['no weeks', {}],
    ['weeks that is no array', { weeks: 'x' }],
    ['a null week', { weeks: [null] }],
    ['a week with no weekEnd', { weeks: [{ weekStart: '2026-11-23' }] }],
    ['a week that is not a date shape', { weeks: [{ weekStart: '2026-11-23', weekEnd: 'x' }] }],
  ])('returns unexpected for a 200 with %s (AC-1)', async (_name, body) => {
    fetchMock.mockResolvedValue(json(body));

    await expect(getGoalArchiveImpact(GOAL)).resolves.toEqual(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-1)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    await expect(getGoalArchiveImpact(GOAL)).resolves.toEqual(unexpected);
  });

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
    [403, 'forbidden'],
    [404, 'goal_not_found'],
  ])('maps a %s %s to that failure (AC-1)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    await expect(getGoalArchiveImpact(GOAL)).resolves.toEqual({
      ok: false,
      status,
      error: { code },
    });
  });

  it.each([
    ['a 500', () => fetchMock.mockResolvedValue(json({ code: 'unexpected' }, 500))],
    ['a 404 with another code', () => fetchMock.mockResolvedValue(json({ code: 'other' }, 404))],
    ['a rejection', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['an abort', () => fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'))],
  ])('returns unexpected for %s, never throws and never retries (AC-1)', async (_n, arrange) => {
    arrange();

    await expect(getGoalArchiveImpact(GOAL)).resolves.toEqual(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-1)', async () => {
    fetchMock.mockResolvedValueOnce(json(nestBody));
    await getGoalArchiveImpact(GOAL);
    fetchMock.mockRejectedValueOnce(new Error('boom'));
    await getGoalArchiveImpact(GOAL);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
