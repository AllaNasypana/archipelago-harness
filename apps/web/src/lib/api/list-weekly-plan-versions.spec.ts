// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { listWeeklyPlanVersions, toHistory } from './list-weekly-plan-versions';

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
const mappedGoal = {
  goalId: 'goal-1',
  name: 'Read books',
  plannedAttention: 60,
  completed: false,
  archived: false,
  causesNeedsReview: true,
  project: { name: 'Learning', archived: false },
};
const item = (number: number, patch: object = {}) => ({
  number,
  confirmedAt: '2026-11-24T08:00:00Z',
  original: number === 1,
  current: number === 2,
  goals: [goal],
  totalPlannedAttention: 60,
  unallocated: 40,
  needsReview: true,
  needsReviewReasons: ['unallocated', 'inactive_goals'],
  ...patch,
});
const mappedItem = (number: number) => ({
  number,
  confirmedAt: '2026-11-24T08:00:00Z',
  original: number === 1,
  current: number === 2,
  goals: [mappedGoal],
  totalPlannedAttention: 60,
  unallocated: 40,
  needsReview: true,
  needsReviewReasons: ['unallocated', 'inactive_goals'],
});
const body = { weekStart: WEEK, timeZone: 'Europe/Kyiv', version: 2, items: [item(2), item(1)] };
const withItem = (patch: object) => ({ ...body, items: [item(2, patch)] });
const withGoal = (patch: object) => ({
  ...body,
  items: [item(2, { goals: [{ ...goal, ...patch }] })],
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

describe('listWeeklyPlanVersions (US-06-10-web AC-1, AC-2, AC-6)', () => {
  it('sends GET /api/v1/focus/plans/{week}/versions with a Bearer token, no-store and a 5000 ms timeout (AC-6)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    fetchMock.mockResolvedValue(json(body));

    await listWeeklyPlanVersions(WEEK);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/focus/plans/2026-11-23/versions');
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS');
    expect(init.body).toBeUndefined();
    expect(timeout).toHaveBeenCalledWith(5000);
  });

  it('URL-encodes the week so it cannot add a path segment or a parameter (AC-6)', async () => {
    fetchMock.mockResolvedValue(json(body));

    await listWeeklyPlanVersions('2026-11-23/../x?y=1');

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toBe(
      'http://localhost:3001/api/v1/focus/plans/2026-11-23%2F..%2Fx%3Fy%3D1/versions',
    );
  });

  it('returns the zone and the items in the order given, with the fields the tab uses only (AC-1, AC-2)', async () => {
    fetchMock.mockResolvedValue(json({ ...body, extra: 1 }));

    const result = await listWeeklyPlanVersions(WEEK);

    expect(result).toEqual({
      ok: true,
      data: { timeZone: 'Europe/Kyiv', items: [mappedItem(2), mappedItem(1)] },
    });
    expect(result.ok && Object.keys(result.data)).toEqual(['timeZone', 'items']);
    expect(result.ok && JSON.stringify(result.data)).not.toMatch(/"version"/);
  });

  it('keeps the order of the goals of a version as the api gives it (AC-2)', async () => {
    const second = { ...goal, goalId: 'goal-2', name: 'A' };
    fetchMock.mockResolvedValue(json(withItem({ goals: [goal, second] })));

    const result = await listWeeklyPlanVersions(WEEK);

    expect(result.ok && result.data.items[0].goals.map((g) => g.goalId)).toEqual([
      'goal-1',
      'goal-2',
    ]);
  });

  it('accepts a week without a plan: no items (AC-1)', async () => {
    fetchMock.mockResolvedValue(json({ weekStart: WEEK, timeZone: 'UTC', version: 0, items: [] }));

    expect(await listWeeklyPlanVersions(WEEK)).toEqual({
      ok: true,
      data: { timeZone: 'UTC', items: [] },
    });
  });

  it.each(['session_missing', 'session_expired'])(
    'passes the token failure %s through without calling the api (AC-6)',
    async (code) => {
      const failure = { ok: false as const, status: 401, error: { code } };
      liveToken.mockResolvedValue(failure);

      expect(await listWeeklyPlanVersions(WEEK)).toEqual(failure);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
  ])('maps an api %i %s unchanged (AC-6)', async (status, code) => {
    fetchMock.mockResolvedValue(json({ code }, status));

    expect(await listWeeklyPlanVersions(WEEK)).toEqual({ ok: false, status, error: { code } });
  });

  it('maps a 400 validation_failed on week to the field error (AC-6)', async () => {
    const error = { code: 'validation_failed', fieldErrors: { week: ['monday'] } };
    fetchMock.mockResolvedValue(json(error, 400));

    expect(await listWeeklyPlanVersions(WEEK)).toEqual({ ok: false, status: 400, error });
  });

  it.each([
    ['500 internal_error', 500, { code: 'internal_error' }],
    ['403', 403, { code: 'forbidden' }],
    ['400 without a code', 400, {}],
  ])('returns unexpected for an api %s (AC-6)', async (_name, status, payload) => {
    fetchMock.mockResolvedValue(json(payload, status));

    expect(await listWeeklyPlanVersions(WEEK)).toEqual(unexpected);
  });

  it.each([
    ['a missing timeZone', { ...body, timeZone: undefined }],
    ['an empty timeZone', { ...body, timeZone: '' }],
    ['items that are no array', { ...body, items: {} }],
    ['a version number of 0', withItem({ number: 0 })],
    ['a fractional number', withItem({ number: 1.5 })],
    ['a string confirmedAt', withItem({ confirmedAt: 20261124 })],
    ['a string original', withItem({ original: 'yes' })],
    ['a missing current', withItem({ current: undefined })],
    ['a fractional total', withItem({ totalPlannedAttention: 99.5 })],
    ['a string unallocated', withItem({ unallocated: '40' })],
    ['a string needsReview', withItem({ needsReview: 'true' })],
    ['missing needsReviewReasons', withItem({ needsReviewReasons: undefined })],
    ['needsReviewReasons that is no array', withItem({ needsReviewReasons: 'unallocated' })],
    ['an unknown reason', withItem({ needsReviewReasons: ['not_fully_allocated'] })],
    ['a missing causesNeedsReview', withGoal({ causesNeedsReview: undefined })],
    ['a string causesNeedsReview', withGoal({ causesNeedsReview: 'yes' })],
    ['goals that are no array', withItem({ goals: {} })],
    ['a null item', { ...body, items: [null] }],
    ['a goal without a name', withGoal({ name: undefined })],
    ['a fractional plannedAttention', withGoal({ plannedAttention: 12.5 })],
    ['a goal without a project', withGoal({ project: undefined })],
  ])('returns unexpected for a 200 with %s (AC-6)', async (_name, payload) => {
    fetchMock.mockResolvedValue(json(payload));

    expect(await listWeeklyPlanVersions(WEEK)).toMatchObject(unexpected);
  });

  it.each([
    ['a JSON array body', []],
    ['a JSON null body', null],
    ['a JSON string body', 'versions'],
  ])('returns unexpected for %s (AC-6)', async (_name, payload) => {
    fetchMock.mockResolvedValue(json(payload));

    expect(await listWeeklyPlanVersions(WEEK)).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-6)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await listWeeklyPlanVersions(WEEK)).toMatchObject(unexpected);
  });

  it.each([
    ['a network failure', new Error('network')],
    ['a timeout', new DOMException('slow', 'TimeoutError')],
  ])('returns unexpected, does not throw and does not retry on %s (AC-6)', async (_n, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await listWeeklyPlanVersions(WEEK)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-6)', async () => {
    fetchMock.mockResolvedValueOnce(json(body)).mockRejectedValueOnce(new Error('x'));

    await listWeeklyPlanVersions(WEEK);
    await listWeeklyPlanVersions(WEEK);

    expect(console.log).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});

describe('toHistory (US-06-10-web AC-1, AC-6)', () => {
  it('maps a valid body and drops the extra fields of the api', () => {
    expect(toHistory(body)).toEqual({
      timeZone: 'Europe/Kyiv',
      items: [mappedItem(2), mappedItem(1)],
    });
  });

  it('accepts items: [] and answers null for a body that is no object', () => {
    expect(toHistory({ timeZone: 'UTC', items: [] })).toEqual({ timeZone: 'UTC', items: [] });
    expect(toHistory(null)).toBeNull();
    expect(toHistory([])).toBeNull();
    expect(toHistory({ items: [] })).toBeNull();
  });

  it('answers null for a bad item field or a bad Goal', () => {
    expect(toHistory(withItem({ number: 0 }))).toBeNull();
    expect(toHistory(withItem({ original: 'yes' }))).toBeNull();
    expect(toHistory(withGoal({ plannedAttention: 'x' }))).toBeNull();
    expect(toHistory(withItem({ needsReviewReasons: ['other'] }))).toBeNull();
    expect(toHistory(withGoal({ causesNeedsReview: 1 }))).toBeNull();
  });
});
