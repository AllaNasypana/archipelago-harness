// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { saveWeeklyPlan } from './save-weekly-plan';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const WEEK = '2026-11-23';
const request = {
  version: 2,
  goals: [
    { goalId: 'goal-2', plannedAttention: 30 },
    { goalId: 'goal-1', plannedAttention: '5%' },
  ],
};
const plan = {
  version: 3,
  originalVersion: 1,
  confirmedAt: '2026-11-24T08:00:00Z',
  goals: [
    {
      goalId: 'goal-2',
      name: 'Ship the app',
      plannedAttention: 30,
      completed: false,
      archived: false,
      causesNeedsReview: false,
      project: { id: 'project-2', name: 'Work', archived: false },
    },
  ],
  totalPlannedAttention: 30,
  unallocated: 70,
  needsReview: true,
  needsReviewReasons: ['unallocated'],
};
const body = { weekStart: WEEK, timeZone: 'Europe/Kyiv', plan };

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

describe('saveWeeklyPlan (US-06-07-web AC-2, AC-5, AC-6)', () => {
  it('sends PUT /api/v1/focus/plans/{week} with a Bearer token, JSON, no-store and a 5000 ms timeout (AC-2)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock.mockResolvedValue(json(body));

    await saveWeeklyPlan(WEEK, request);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/focus/plans/2026-11-23');
    expect(init.method).toBe('PUT');
    expect(init.cache).toBe('no-store');
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer ACCESS');
    expect(headers.get('content-type')).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual(request);
    expect(timeout).toHaveBeenCalledWith(5000);
  });

  it('rebuilds the body from version and goals only and encodes the week (AC-2)', async () => {
    fetchMock.mockResolvedValue(json(body));

    await saveWeeklyPlan('2026-11-23/../x?y=1', {
      ...request,
      weekStart: WEEK,
      goals: [{ goalId: 'goal-2', plannedAttention: 30, x: 1 }],
    } as unknown as typeof request);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/focus/plans/2026-11-23%2F..%2Fx%3Fy%3D1');
    expect(JSON.parse(init.body as string)).toEqual({
      version: 2,
      goals: [{ goalId: 'goal-2', plannedAttention: 30 }],
    });
  });

  it('returns the saved plan with the fields the page uses only (AC-2)', async () => {
    fetchMock.mockResolvedValue(json({ ...body, extra: 1 }));

    expect(await saveWeeklyPlan(WEEK, request)).toEqual({
      ok: true,
      data: {
        timeZone: 'Europe/Kyiv',
        plan: {
          version: 3,
          confirmedAt: '2026-11-24T08:00:00Z',
          goals: [
            {
              goalId: 'goal-2',
              name: 'Ship the app',
              plannedAttention: 30,
              completed: false,
              archived: false,
              causesNeedsReview: false,
              project: { name: 'Work', archived: false },
            },
          ],
          totalPlannedAttention: 30,
          unallocated: 70,
          needsReview: true,
          needsReviewReasons: ['unallocated'],
        },
      },
    });
  });

  it.each([
    ['a plan of null', { weekStart: WEEK, timeZone: 'UTC', plan: null }],
    ['missing needsReviewReasons', { ...body, plan: { ...plan, needsReviewReasons: undefined } }],
    ['a missing plan', { weekStart: WEEK, timeZone: 'UTC' }],
    ['a version of 0', { ...body, plan: { ...plan, version: 0 } }],
    ['a JSON array body', []],
    ['a JSON null body', null],
  ])('returns unexpected for a 200 with %s (AC-2, D-06-13)', async (_name, payload) => {
    fetchMock.mockResolvedValue(json(payload));

    expect(await saveWeeklyPlan(WEEK, request)).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-2)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await saveWeeklyPlan(WEEK, request)).toMatchObject(unexpected);
  });

  it.each(['session_missing', 'session_expired'])(
    'passes the token failure %s through without calling the api (AC-6)',
    async (code) => {
      const failure = { ok: false as const, status: 401, error: { code } };
      liveToken.mockResolvedValue(failure);

      expect(await saveWeeklyPlan(WEEK, request)).toEqual(failure);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
    [409, 'stale_write'],
    [422, 'week_in_past'],
    [422, 'week_beyond_planning_range'],
    [409, 'week_finalized'],
  ])('maps an api %i %s unchanged (AC-5, AC-6)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    expect(await saveWeeklyPlan(WEEK, request)).toEqual({ ok: false, status, error: { code } });
  });

  it('drops any fieldErrors a stale_write carries (AC-5)', async () => {
    fetchMock.mockResolvedValue(
      json({ code: 'stale_write', fieldErrors: { 'goals.0.goalId': ['goal_archived'] } }, 409),
    );

    expect(await saveWeeklyPlan(WEEK, request)).toEqual({
      ok: false,
      status: 409,
      error: { code: 'stale_write' },
    });
  });

  it.each(['project_archived', 'goal_archived', 'goal_completed'])(
    'keeps the goals.<i>.goalId fieldErrors of a 409 %s (AC-6, D-06-14)',
    async (code) => {
      const fieldErrors = { 'goals.0.goalId': [code], 'goals.1.goalId': [code] };
      fetchMock.mockResolvedValue(json({ code, fieldErrors, detail: 'secret stack' }, 409));

      expect(await saveWeeklyPlan(WEEK, request)).toEqual({
        ok: false,
        status: 409,
        error: { code, fieldErrors },
      });
    },
  );

  it.each([
    ['an index past the sent Goals', { 'goals.2.goalId': ['goal_archived'] }],
    ['a key that is not goals.<i>.goalId', { 'goals.0.plannedAttention': ['goal_archived'] }],
    ['a value that is not a Goal code', { 'goals.0.goalId': ['stale_write'] }],
    ['empty fieldErrors', {}],
    ['no fieldErrors', undefined],
  ])('returns unexpected for a 409 goal_archived with %s (AC-6)', async (_n, fieldErrors) => {
    fetchMock.mockResolvedValue(json({ code: 'goal_archived', fieldErrors }, 409));

    expect(await saveWeeklyPlan(WEEK, request)).toEqual(unexpected);
  });

  it.each([
    ['400 validation_failed', 400, { code: 'validation_failed' }],
    ['403 forbidden', 403, { code: 'forbidden' }],
    ['404 goal_not_found', 404, { code: 'goal_not_found' }],
    ['422 unprocessable', 422, { code: 'unprocessable' }],
    ['500', 500, { code: 'internal_error' }],
  ])('returns unexpected for an api %s (AC-6)', async (_name, status, payload) => {
    fetchMock.mockResolvedValue(json(payload, status));

    expect(await saveWeeklyPlan(WEEK, request)).toEqual(unexpected);
  });

  it.each([
    ['a network failure', new Error('network')],
    ['a timeout', new DOMException('slow', 'TimeoutError')],
  ])('returns unexpected, does not throw and does not retry on %s (AC-6)', async (_n, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await saveWeeklyPlan(WEEK, request)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-6)', async () => {
    fetchMock.mockResolvedValueOnce(json(body)).mockRejectedValueOnce(new Error('x'));

    await saveWeeklyPlan(WEEK, request);
    await saveWeeklyPlan(WEEK, request);

    expect(console.log).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});
