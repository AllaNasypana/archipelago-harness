// @vitest-environment node
import { confirmWeeklyPlan } from './confirm-weekly-plan';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 201) => new Response(JSON.stringify(body), { status });
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const WEEK = '2026-11-23';
const request = {
  version: 0,
  goals: [
    { goalId: 'goal-2', plannedAttention: 30 },
    { goalId: 'goal-1', plannedAttention: '5%' },
  ],
};
const plan = {
  version: 1,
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

describe('confirmWeeklyPlan (US-06-02-web AC-3, AC-4, AC-5)', () => {
  it('sends POST /api/v1/focus/plans/{week} with a Bearer token, JSON and a 5000 ms timeout (AC-3)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock.mockResolvedValue(json(body));

    await confirmWeeklyPlan(WEEK, request);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/focus/plans/2026-11-23');
    expect(init.method).toBe('POST');
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer ACCESS');
    expect(headers.get('content-type')).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual(request);
    expect(timeout).toHaveBeenCalledWith(5000);
  });

  it('rebuilds the body from version and goals only (AC-3)', async () => {
    fetchMock.mockResolvedValue(json(body));
    const extra = {
      ...request,
      weekStart: WEEK,
      goals: [{ goalId: 'goal-2', plannedAttention: 30, x: 1 }],
    };

    await confirmWeeklyPlan(WEEK, extra);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual({
      version: 0,
      goals: [{ goalId: 'goal-2', plannedAttention: 30 }],
    });
  });

  it('URL-encodes the week so it cannot add a path segment or a parameter (AC-3)', async () => {
    fetchMock.mockResolvedValue(json(body));

    await confirmWeeklyPlan('2026-11-23/../x?y=1', request);

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe('http://localhost:3001/api/v1/focus/plans/2026-11-23%2F..%2Fx%3Fy%3D1');
  });

  it('returns the created plan with the fields the page uses only (AC-3)', async () => {
    fetchMock.mockResolvedValue(json({ ...body, extra: 1 }));

    expect(await confirmWeeklyPlan(WEEK, request)).toEqual({
      ok: true,
      data: {
        timeZone: 'Europe/Kyiv',
        plan: {
          version: 1,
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
    ['an empty timeZone', { ...body, timeZone: '' }],
    ['a version of 0', { ...body, plan: { ...plan, version: 0 } }],
    [
      'a goal without a name',
      { ...body, plan: { ...plan, goals: [{ ...plan.goals[0], name: 1 }] } },
    ],
    ['a JSON array body', []],
    ['a JSON null body', null],
  ])('returns unexpected for a 201 with %s (AC-3, D-06-13)', async (_name, payload) => {
    fetchMock.mockResolvedValue(json(payload));

    expect(await confirmWeeklyPlan(WEEK, request)).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON 201 body (AC-3)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 201 }));

    expect(await confirmWeeklyPlan(WEEK, request)).toMatchObject(unexpected);
  });

  it.each(['session_missing', 'session_expired'])(
    'passes the token failure %s through without calling the api (AC-5)',
    async (code) => {
      const failure = { ok: false as const, status: 401, error: { code } };
      liveToken.mockResolvedValue(failure);

      expect(await confirmWeeklyPlan(WEEK, request)).toEqual(failure);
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
  ])('maps an api %i %s unchanged (AC-5)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    expect(await confirmWeeklyPlan(WEEK, request)).toEqual({ ok: false, status, error: { code } });
  });

  it('drops any fieldErrors a week refusal carries (AC-5)', async () => {
    fetchMock.mockResolvedValue(
      json({ code: 'week_finalized', fieldErrors: { 'goals.0.goalId': ['goal_archived'] } }, 409),
    );

    expect(await confirmWeeklyPlan(WEEK, request)).toEqual({
      ok: false,
      status: 409,
      error: { code: 'week_finalized' },
    });
  });

  it.each(['project_archived', 'goal_archived', 'goal_completed'])(
    'keeps the goals.<i>.goalId fieldErrors of a 409 %s (AC-4, D-06-14)',
    async (code) => {
      const fieldErrors = { 'goals.0.goalId': [code], 'goals.1.goalId': [code] };
      fetchMock.mockResolvedValue(json({ code, fieldErrors, detail: 'secret stack' }, 409));

      expect(await confirmWeeklyPlan(WEEK, request)).toEqual({
        ok: false,
        status: 409,
        error: { code, fieldErrors },
      });
    },
  );

  it.each([
    ['an index past the sent Goals', { 'goals.2.goalId': ['goal_archived'] }],
    ['a key that is not goals.<i>.goalId', { 'goals.0.plannedAttention': ['goal_archived'] }],
    ['a non-numeric index', { 'goals.x.goalId': ['goal_archived'] }],
    ['a value that is not a Goal code', { 'goals.0.goalId': ['stale_write'] }],
    ['a value that is not a list', { 'goals.0.goalId': 'goal_archived' }],
    [
      'an entry that is not usable beside a good one',
      {
        'goals.0.goalId': ['goal_archived'],
        'goals.5.goalId': ['goal_archived'],
      },
    ],
    ['empty fieldErrors', {}],
    ['no fieldErrors', undefined],
  ])('returns unexpected for a 409 goal_archived with %s (AC-4)', async (_n, fieldErrors) => {
    fetchMock.mockResolvedValue(json({ code: 'goal_archived', fieldErrors }, 409));

    expect(await confirmWeeklyPlan(WEEK, request)).toEqual(unexpected);
  });

  it.each([
    [
      '400 validation_failed with a field',
      400,
      { code: 'validation_failed', fieldErrors: { 'goals.0.plannedAttention': ['min'] } },
    ],
    ['400 without a code', 400, {}],
    ['403 forbidden', 403, { code: 'forbidden' }],
    ['404 goal_not_found', 404, { code: 'goal_not_found' }],
    ['409 goal_archived', 409, { code: 'goal_archived' }],
    ['422', 422, { code: 'unprocessable' }],
    ['429', 429, { code: 'rate_limited' }],
    ['500', 500, { code: 'internal_error' }],
  ])('returns unexpected for an api %s (fields: [], AC-4)', async (_name, status, payload) => {
    fetchMock.mockResolvedValue(json(payload, status));

    expect(await confirmWeeklyPlan(WEEK, request)).toEqual(unexpected);
  });

  it.each([
    ['a network failure', new Error('network')],
    ['a timeout', new DOMException('slow', 'TimeoutError')],
  ])('returns unexpected, does not throw and does not retry on %s (AC-4)', async (_n, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await confirmWeeklyPlan(WEEK, request)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-4)', async () => {
    fetchMock.mockResolvedValueOnce(json(body)).mockRejectedValueOnce(new Error('x'));

    await confirmWeeklyPlan(WEEK, request);
    await confirmWeeklyPlan(WEEK, request);

    expect(console.log).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});
