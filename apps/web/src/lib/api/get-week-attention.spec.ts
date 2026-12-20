// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { getWeekAttention, toWeekAttention } from './get-week-attention';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const WEEK = '2026-11-23';
const project = { id: 'project-1', name: 'Learning', archived: false };
const goal = (patch: object = {}) => ({
  goalId: 'goal-1',
  name: 'Read books',
  completed: false,
  archived: false,
  project,
  minutes: 60,
  actual: 60,
  ...patch,
});
const mappedGoal = (patch: object = {}) => ({
  ...goal(patch),
  project: { name: 'Learning', archived: false },
});
const planned = (patch: object = {}) => ({ ...goal(), plannedAttention: 60, ...patch });
const version = (patch: object = {}) => ({
  version: 2,
  focusMinutes: 60,
  unplannedMinutes: 40,
  focus: 60,
  unplanned: 40,
  goals: [planned()],
  unplannedGoals: [goal({ goalId: 'goal-9', minutes: 40, actual: 40 })],
  ...patch,
});
const mappedVersion = () => ({
  version: 2,
  unplannedMinutes: 40,
  unplanned: 40,
  goals: [{ ...mappedGoal(), plannedAttention: 60 }],
  unplannedGoals: [mappedGoal({ goalId: 'goal-9', minutes: 40, actual: 40 })],
});
const body = (patch: object = {}) => ({
  weekStart: WEEK,
  timeZone: 'Europe/Kyiv',
  trackedMinutes: 100,
  goals: [goal()],
  original: version({ version: 1 }),
  current: version(),
  ...patch,
});
const empty = { trackedMinutes: 0, original: null, current: null };
const withGoals = (goals: object[]) => body({ current: version({ goals }) });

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

describe('getWeekAttention (US-06-11-web AC-1, AC-3, AC-5, AC-6)', () => {
  it('sends GET /api/v1/analytics/weeks/{week}/attention with a Bearer token, no-store and a 5000 ms timeout (AC-6)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock.mockResolvedValue(json(body()));

    await getWeekAttention(WEEK);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/analytics/weeks/2026-11-23/attention');
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    expect(init.body).toBeUndefined();
    expect(timeout).toHaveBeenCalledWith(5000);
  });

  it('URL-encodes the week so it cannot add a path segment or a parameter (AC-6)', async () => {
    fetchMock.mockResolvedValue(json(body()));

    await getWeekAttention('2026-11-23/../x?y=1');

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe(
      'http://localhost:3001/api/v1/analytics/weeks/2026-11-23%2F..%2Fx%3Fy%3D1/attention',
    );
  });

  it('returns the fields the tab draws only, the versions and rows in the order given (AC-1)', async () => {
    fetchMock.mockResolvedValue(json({ ...body(), extra: 1 }));

    const result = await getWeekAttention(WEEK);

    expect(result).toEqual({
      ok: true,
      data: {
        trackedMinutes: 100,
        original: { ...mappedVersion(), version: 1 },
        current: mappedVersion(),
      },
    });
    expect(result.ok && Object.keys(result.data)).toEqual([
      'trackedMinutes',
      'original',
      'current',
    ]);
    expect(result.ok && JSON.stringify(result.data)).not.toMatch(
      /focusMinutes|"focus"|timeZone|weekStart|"id"/,
    );
  });

  it('keeps null versions and null shares of a week without time (AC-5, AC-6)', async () => {
    const noTime = version({
      unplannedMinutes: 0,
      unplanned: null,
      goals: [planned({ minutes: 0, actual: null })],
      unplannedGoals: [],
    });
    const noTimeBody = body({ trackedMinutes: 0, original: noTime, current: noTime });
    fetchMock.mockResolvedValueOnce(json(noTimeBody));
    fetchMock.mockResolvedValueOnce(json(body({ ...empty, goals: [] })));

    const withPlan = await getWeekAttention(WEEK);
    const withoutPlan = await getWeekAttention(WEEK);

    expect(withPlan.ok && withPlan.data.current?.unplanned).toBeNull();
    expect(withPlan.ok && withPlan.data.current?.goals[0].actual).toBeNull();
    expect(withoutPlan).toEqual({ ok: true, data: empty });
  });

  it('keeps an unrounded share as the api gives it (AC-3)', async () => {
    fetchMock.mockResolvedValue(
      json(body({ current: version({ unplanned: 100 / 3, unplannedMinutes: 1 }) })),
    );

    const result = await getWeekAttention(WEEK);

    expect(result.ok && result.data.current?.unplanned).toBe(100 / 3);
  });

  it.each(['session_missing', 'session_expired'])(
    'passes the token failure %s through without calling the api (AC-6)',
    async (code) => {
      const failure = { ok: false as const, status: 401, error: { code } };
      liveToken.mockResolvedValue(failure);

      expect(await getWeekAttention(WEEK)).toEqual(failure);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
  ])('maps an api %i %s unchanged (AC-6)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    expect(await getWeekAttention(WEEK)).toEqual({ ok: false, status, error: { code } });
  });

  it('maps a 400 validation_failed on week to the field error (AC-6)', async () => {
    const error = { code: 'validation_failed', fieldErrors: { week: ['monday'] } };
    fetchMock.mockResolvedValue(json(error, 400));

    expect(await getWeekAttention(WEEK)).toEqual({ ok: false, status: 400, error });
  });

  it.each([
    ['500 internal_error', 500, { code: 'internal_error' }],
    ['403', 403, { code: 'forbidden' }],
    ['400 without a code', 400, {}],
  ])('returns unexpected for an api %s (AC-6)', async (_name, status, payload) => {
    fetchMock.mockResolvedValue(json(payload, status));

    expect(await getWeekAttention(WEEK)).toEqual(unexpected);
  });

  it.each([
    ['one version null', body({ original: null })],
    ['the other version null', body({ current: null })],
    ['a string actual', withGoals([planned({ actual: '60' })])],
    ['a null actual with tracked > 0', withGoals([planned({ actual: null })])],
    ['a number actual with tracked 0', body({ trackedMinutes: 0 })],
    ['a null unplanned with tracked > 0', body({ current: version({ unplanned: null }) })],
    ['a negative minutes', withGoals([planned({ minutes: -1 })])],
    ['a fractional minutes', withGoals([planned({ minutes: 1.5 })])],
    ['a negative trackedMinutes', body({ trackedMinutes: -1 })],
    ['a fractional unplannedMinutes', body({ current: version({ unplannedMinutes: 0.5 }) })],
    ['a version of 0', body({ current: version({ version: 0 }) })],
    ['a fractional plannedAttention', withGoals([planned({ plannedAttention: 12.5 })])],
    ['goals that are no array', body({ current: version({ goals: {} }) })],
    ['unplannedGoals that are no array', body({ current: version({ unplannedGoals: {} }) })],
    ['a goal without a project', withGoals([planned({ project: undefined })])],
    ['a goal without a name', withGoals([planned({ name: undefined })])],
  ])('returns unexpected for a 200 with %s (AC-6)', async (_name, payload) => {
    fetchMock.mockResolvedValue(json(payload));

    expect(await getWeekAttention(WEEK)).toMatchObject(unexpected);
  });

  it.each([
    ['a JSON array body', []],
    ['a JSON null body', null],
    ['a JSON string body', 'attention'],
  ])('returns unexpected for %s (AC-6)', async (_name, payload) => {
    fetchMock.mockResolvedValue(json(payload));

    expect(await getWeekAttention(WEEK)).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-6)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await getWeekAttention(WEEK)).toMatchObject(unexpected);
  });

  it.each([
    ['a network failure', new Error('network')],
    ['a timeout', new DOMException('slow', 'TimeoutError')],
  ])('returns unexpected, does not throw and does not retry on %s (AC-6)', async (_n, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await getWeekAttention(WEEK)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-6)', async () => {
    fetchMock.mockResolvedValueOnce(json(body())).mockRejectedValueOnce(new Error('x'));

    await getWeekAttention(WEEK);
    await getWeekAttention(WEEK);

    expect(console.log).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});

describe('toWeekAttention (US-06-11-web AC-1, AC-6)', () => {
  it('maps a valid body and drops the fields the tab does not draw', () => {
    expect(toWeekAttention(body())).toEqual({
      trackedMinutes: 100,
      original: { ...mappedVersion(), version: 1 },
      current: mappedVersion(),
    });
  });

  it('accepts both versions null and answers null for a body that is no object', () => {
    expect(toWeekAttention(body(empty))).toEqual(empty);
    expect(toWeekAttention(null)).toBeNull();
    expect(toWeekAttention([])).toBeNull();
  });

  it('answers null for one null version or a bad share', () => {
    expect(toWeekAttention(body({ original: null }))).toBeNull();
    expect(toWeekAttention(body({ current: version({ unplanned: 'x' }) }))).toBeNull();
  });
});
