// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { getCarryForward } from './get-carry-forward';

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
  confirmedAt: '2026-11-17T08:00:00Z',
  goals: [goal],
  totalPlannedAttention: 60,
  unallocated: 40,
  needsReview: true,
  needsReviewReasons: ['unallocated', 'inactive_goals'],
};
const body = { weekStart: '2026-11-16', timeZone: 'Europe/Kyiv', plan };
const mappedPlan = {
  version: 2,
  confirmedAt: '2026-11-17T08:00:00Z',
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

describe('getCarryForward (US-06-09-web AC-1, AC-6, AC-7)', () => {
  it('sends GET /api/v1/focus/plans/{week}/carry-forward with a Bearer token, no-store and a 5000 ms timeout (AC-1)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock.mockResolvedValue(json(body));

    await getCarryForward(WEEK);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/focus/plans/2026-11-23/carry-forward');
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    expect(init.body).toBeUndefined();
    expect(timeout).toHaveBeenCalledWith(5000);
  });

  it('URL-encodes the week so it cannot add a path segment or a parameter (AC-1)', async () => {
    fetchMock.mockResolvedValue(json(body));

    await getCarryForward('2026-11-23/../x?y=1');

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe(
      'http://localhost:3001/api/v1/focus/plans/2026-11-23%2F..%2Fx%3Fy%3D1/carry-forward',
    );
  });

  it('returns the source weekStart and the plan with the fields the form uses, in order (AC-1)', async () => {
    const second = { ...goal, goalId: 'goal-2', name: 'A' };
    fetchMock.mockResolvedValue(
      json({ ...body, extra: 1, plan: { ...plan, goals: [goal, second] } }),
    );

    const result = await getCarryForward(WEEK);

    expect(result).toMatchObject({ ok: true, data: { weekStart: '2026-11-16' } });
    expect(result.ok && result.data.plan?.goals.map((g) => g.goalId)).toEqual(['goal-1', 'goal-2']);
    expect(result.ok && result.data.plan).toMatchObject({
      version: 2,
      needsReview: true,
      needsReviewReasons: ['unallocated', 'inactive_goals'],
    });
    expect(result.ok && result.data.plan?.goals[0].causesNeedsReview).toBe(true);
  });

  it('maps one plan exactly like the plan read does (AC-1)', async () => {
    fetchMock.mockResolvedValue(json(body));

    expect(await getCarryForward(WEEK)).toEqual({
      ok: true,
      data: { weekStart: '2026-11-16', plan: mappedPlan },
    });
  });

  it('returns plan null when there is nothing to carry (AC-6)', async () => {
    fetchMock.mockResolvedValue(json({ weekStart: '2026-11-16', timeZone: 'UTC', plan: null }));

    expect(await getCarryForward(WEEK)).toEqual({
      ok: true,
      data: { weekStart: '2026-11-16', plan: null },
    });
  });

  it.each(['session_missing', 'session_expired'])(
    'passes the token failure %s through without calling the api (AC-7)',
    async (code) => {
      const failure = { ok: false as const, status: 401, error: { code } };
      liveToken.mockResolvedValue(failure);

      expect(await getCarryForward(WEEK)).toEqual(failure);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
  ])('maps an api %i %s unchanged (AC-7)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    expect(await getCarryForward(WEEK)).toEqual({ ok: false, status, error: { code } });
  });

  it('maps a 400 validation_failed on week to the field error (AC-7)', async () => {
    const error = { code: 'validation_failed', fieldErrors: { week: ['monday'] } };
    fetchMock.mockResolvedValue(json(error, 400));

    expect(await getCarryForward(WEEK)).toEqual({ ok: false, status: 400, error });
  });

  it.each([
    ['500 internal_error', 500, { code: 'internal_error' }],
    ['403', 403, { code: 'forbidden' }],
    ['400 without a code', 400, {}],
  ])('returns unexpected for an api %s (AC-7)', async (_name, status, payload) => {
    fetchMock.mockResolvedValue(json(payload, status));

    expect(await getCarryForward(WEEK)).toEqual(unexpected);
  });

  it.each([
    ['a missing weekStart', { timeZone: 'UTC', plan: null }],
    ['a weekStart that is no date', { ...body, weekStart: 'last week' }],
    ['a numeric weekStart', { ...body, weekStart: 20261116 }],
    ['a missing plan', { weekStart: '2026-11-16', timeZone: 'UTC' }],
    ['a missing timeZone', { weekStart: '2026-11-16', plan }],
    ['a version of 0', { ...body, plan: { ...plan, version: 0 } }],
    ['a string needsReview', { ...body, plan: { ...plan, needsReview: 'true' } }],
    ['missing reasons', { ...body, plan: { ...plan, needsReviewReasons: undefined } }],
    [
      'a string causesNeedsReview',
      { ...body, plan: { ...plan, goals: [{ ...goal, causesNeedsReview: 'yes' }] } },
    ],
    ['goals that are no array', { ...body, plan: { ...plan, goals: {} } }],
    [
      'a goal without a name',
      { ...body, plan: { ...plan, goals: [{ ...goal, name: undefined }] } },
    ],
    ['a null goal', { ...body, plan: { ...plan, goals: [null] } }],
  ])('returns unexpected for a 200 with %s (AC-7)', async (_name, payload) => {
    fetchMock.mockResolvedValue(json(payload));

    expect(await getCarryForward(WEEK)).toMatchObject(unexpected);
  });

  it.each([
    ['a JSON array body', []],
    ['a JSON null body', null],
  ])('returns unexpected for %s (AC-7)', async (_name, payload) => {
    fetchMock.mockResolvedValue(json(payload));

    expect(await getCarryForward(WEEK)).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-7)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await getCarryForward(WEEK)).toMatchObject(unexpected);
  });

  it.each([
    ['a network failure', new Error('network')],
    ['a timeout', new DOMException('slow', 'TimeoutError')],
  ])('returns unexpected, does not throw and does not retry on %s (AC-7)', async (_n, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await getCarryForward(WEEK)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-7)', async () => {
    fetchMock.mockResolvedValueOnce(json(body)).mockRejectedValueOnce(new Error('x'));

    await getCarryForward(WEEK);
    await getCarryForward(WEEK);

    expect(console.log).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});
