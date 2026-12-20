// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { getWeeklyPlan, toReasons } from './get-weekly-plan';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const WEEK = '2026-11-23';
const goal = {
  goalId: 'goal-1',
  name: 'Read books',
  plannedAttention: 60,
  completed: false,
  archived: false,
  causesNeedsReview: true,
  project: { id: 'project-1', name: 'Learning', archived: false },
};
const plan = {
  version: 2,
  originalVersion: 1,
  confirmedAt: '2026-11-24T08:00:00Z',
  goals: [goal],
  totalPlannedAttention: 60,
  unallocated: 40,
  needsReview: true,
  needsReviewReasons: ['unallocated', 'inactive_goals'],
};
const body = { weekStart: WEEK, timeZone: 'Europe/Kyiv', plan };
const mappedPlan = {
  version: 2,
  confirmedAt: '2026-11-24T08:00:00Z',
  goals: [
    {
      goalId: 'goal-1',
      name: 'Read books',
      plannedAttention: 60,
      completed: false,
      archived: false,
      causesNeedsReview: true,
      project: { name: 'Learning', archived: false },
    },
  ],
  totalPlannedAttention: 60,
  unallocated: 40,
  needsReview: true,
  needsReviewReasons: ['unallocated', 'inactive_goals'],
};
const withPlan = (patch: object) => ({ ...body, plan: { ...plan, ...patch } });
const withGoal = (patch: object) => ({
  ...body,
  plan: { ...plan, goals: [{ ...goal, ...patch }] },
});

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

describe('getWeeklyPlan (US-06-03-web AC-1, AC-4, AC-6)', () => {
  it('sends GET /api/v1/focus/plans/{week} with a Bearer token, no-store and a 5000 ms timeout (AC-6)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock.mockResolvedValue(json(body));

    await getWeeklyPlan(WEEK);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/focus/plans/2026-11-23');
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    expect(init.body).toBeUndefined();
    expect(timeout).toHaveBeenCalledWith(5000);
  });

  it('URL-encodes the week so it cannot add a path segment or a parameter (AC-6)', async () => {
    fetchMock.mockResolvedValue(json(body));

    await getWeeklyPlan('2026-11-23/../x?y=1');

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe('http://localhost:3001/api/v1/focus/plans/2026-11-23%2F..%2Fx%3Fy%3D1');
  });

  it('returns the plan with the fields the card uses only (AC-1)', async () => {
    fetchMock.mockResolvedValue(json({ ...body, extra: 1 }));

    expect(await getWeeklyPlan(WEEK)).toEqual({
      ok: true,
      data: { timeZone: 'Europe/Kyiv', plan: mappedPlan },
    });
  });

  it('keeps the order of the goals as the api gives it (AC-1)', async () => {
    const second = { ...goal, goalId: 'goal-2', name: 'A' };
    fetchMock.mockResolvedValue(json(withPlan({ goals: [goal, second] })));

    const result = await getWeeklyPlan(WEEK);

    expect(result.ok && result.data.plan?.goals.map((g) => g.goalId)).toEqual(['goal-1', 'goal-2']);
  });

  it('returns plan null for a week without a plan (AC-4)', async () => {
    fetchMock.mockResolvedValue(json({ weekStart: WEEK, timeZone: 'UTC', plan: null }));

    expect(await getWeeklyPlan(WEEK)).toEqual({ ok: true, data: { timeZone: 'UTC', plan: null } });
  });

  it('accepts a plan with no goals, a false needsReview and a version of 1 (AC-1)', async () => {
    fetchMock.mockResolvedValue(
      json(withPlan({ goals: [], version: 1, needsReview: false, unallocated: 0 })),
    );

    expect(await getWeeklyPlan(WEEK)).toMatchObject({
      ok: true,
      data: { plan: { goals: [], version: 1, needsReview: false } },
    });
  });

  it.each(['session_missing', 'session_expired'])(
    'passes the token failure %s through without calling the api (AC-6)',
    async (code) => {
      const failure = { ok: false as const, status: 401, error: { code } };
      liveToken.mockResolvedValue(failure);

      expect(await getWeeklyPlan(WEEK)).toEqual(failure);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
  ])('maps an api %i %s unchanged (AC-6)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    expect(await getWeeklyPlan(WEEK)).toEqual({ ok: false, status, error: { code } });
  });

  it.each([
    ['500 internal_error', 500, { code: 'internal_error' }],
    ['403', 403, { code: 'forbidden' }],
    ['429', 429, { code: 'rate_limited' }],
    ['400 without a code', 400, {}],
  ])('returns unexpected for an api %s (AC-6)', async (_name, status, payload) => {
    fetchMock.mockResolvedValue(json(payload, status));

    expect(await getWeeklyPlan(WEEK)).toEqual(unexpected);
  });

  it('maps a 400 validation_failed on week to the field error (AC-6)', async () => {
    const error = { code: 'validation_failed', fieldErrors: { week: ['monday'] } };
    fetchMock.mockResolvedValue(json(error, 400));

    expect(await getWeeklyPlan(WEEK)).toEqual({ ok: false, status: 400, error });
  });

  it.each([
    ['an empty timeZone', { ...body, timeZone: '' }],
    ['a missing timeZone', { ...body, timeZone: undefined }],
    ['a missing plan', { weekStart: WEEK, timeZone: 'UTC' }],
    ['a version of 0', withPlan({ version: 0 })],
    ['a fractional version', withPlan({ version: 1.5 })],
    ['a string confirmedAt', withPlan({ confirmedAt: 20261124 })],
    ['a fractional total', withPlan({ totalPlannedAttention: 99.5 })],
    ['a string unallocated', withPlan({ unallocated: '40' })],
    ['a string needsReview', withPlan({ needsReview: 'true' })],
    ['missing needsReviewReasons', withPlan({ needsReviewReasons: undefined })],
    ['needsReviewReasons that is no array', withPlan({ needsReviewReasons: 'unallocated' })],
    ['an unknown reason', withPlan({ needsReviewReasons: ['not_fully_allocated'] })],
    ['a missing causesNeedsReview', withGoal({ causesNeedsReview: undefined })],
    ['a string causesNeedsReview', withGoal({ causesNeedsReview: 'yes' })],
    ['goals that are no array', withPlan({ goals: {} })],
    ['a goal without goalId', withGoal({ goalId: undefined })],
    ['a goal without a name', withGoal({ name: undefined })],
    ['a fractional plannedAttention', withGoal({ plannedAttention: 12.5 })],
    ['a string completed', withGoal({ completed: 'no' })],
    ['a missing archived', withGoal({ archived: undefined })],
    ['a goal without a project', withGoal({ project: undefined })],
    ['a project without a name', withGoal({ project: { archived: false } })],
    ['a project with a string archived', withGoal({ project: { name: 'P', archived: 'no' } })],
    ['a null goal', withPlan({ goals: [null] })],
  ])('returns unexpected for a 200 with %s (AC-6)', async (_name, payload) => {
    fetchMock.mockResolvedValue(json(payload));

    expect(await getWeeklyPlan(WEEK)).toMatchObject(unexpected);
  });

  it.each([
    ['a JSON array body', []],
    ['a JSON null body', null],
    ['a JSON string body', 'plan'],
  ])('returns unexpected for %s (AC-6)', async (_name, payload) => {
    fetchMock.mockResolvedValue(json(payload));

    expect(await getWeeklyPlan(WEEK)).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-6)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await getWeeklyPlan(WEEK)).toMatchObject(unexpected);
  });

  it.each([
    ['a network failure', new Error('network')],
    ['a timeout', new DOMException('slow', 'TimeoutError')],
  ])('returns unexpected, does not throw and does not retry on %s (AC-6)', async (_n, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await getWeeklyPlan(WEEK)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-6)', async () => {
    fetchMock.mockResolvedValueOnce(json(body)).mockRejectedValueOnce(new Error('x'));

    await getWeeklyPlan(WEEK);
    await getWeeklyPlan(WEEK);

    expect(console.log).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});

describe('toReasons (US-06-20-web AC-6)', () => {
  it.each([[[]], [['unallocated']], [['unallocated', 'inactive_goals']], [['inactive_goals']]])(
    'accepts %j as it is',
    (value) => {
      expect(toReasons(value)).toEqual(value);
    },
  );

  it.each([[undefined], [null], ['unallocated'], [{}], [['other']], [['unallocated', 1]]])(
    'answers null for %j',
    (value) => {
      expect(toReasons(value)).toBeNull();
    },
  );
});
