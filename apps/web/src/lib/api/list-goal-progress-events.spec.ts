// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { listGoalProgressEvents } from './list-goal-progress-events';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const GOAL = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const apiEvent = (n: number, extra: object = {}) => ({
  id: `e-${n}`,
  previousProgress: 65,
  newProgress: 72,
  note: 'Long run',
  occurredAt: '2026-11-27T16:42:00.000Z',
  timeZone: 'Europe/Kyiv',
  weekStart: '2026-11-23',
  finalized: false,
  ...extra,
});
const trimmed = (n: number, extra: object = {}) => ({
  id: `e-${n}`,
  previousProgress: 65,
  newProgress: 72,
  note: 'Long run',
  occurredAt: '2026-11-27T16:42:00.000Z',
  timeZone: 'Europe/Kyiv',
  finalized: false,
  ...extra,
});
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const urlOf = (call = 0) => new URL((fetchMock.mock.calls[call] as [string])[0]);
const initOf = (call = 0) => (fetchMock.mock.calls[call] as [string, RequestInit])[1];
const empty = { items: [], nextCursor: null, totalCount: 0 };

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

describe('listGoalProgressEvents request (US-05-04-web AC-2)', () => {
  it('sends GET /api/v1/goals/{id}/progress-events with limit=10 and no cursor, once (AC-2)', async () => {
    fetchMock.mockResolvedValue(json(empty));

    await listGoalProgressEvents(GOAL);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(urlOf().origin + urlOf().pathname).toBe(
      `http://localhost:3001/api/v1/goals/${GOAL}/progress-events`,
    );
    expect(Object.fromEntries(urlOf().searchParams)).toEqual({ limit: '10' });
    expect(initOf().method).toBe('GET');
  });

  it('encodes the Goal id in the path (AC-2)', async () => {
    fetchMock.mockResolvedValue(json(empty));

    await listGoalProgressEvents('a b/c?d');

    expect((fetchMock.mock.calls[0] as [string])[0]).toContain(
      '/api/v1/goals/a%20b%2Fc%3Fd/progress-events?',
    );
  });

  it('sends the cursor next to limit=10 (AC-2)', async () => {
    fetchMock.mockResolvedValue(json(empty));

    await listGoalProgressEvents(GOAL, 'a b/c=?');

    expect(Object.fromEntries(urlOf().searchParams)).toEqual({ limit: '10', cursor: 'a b/c=?' });
  });

  it('sends the Bearer token only, no-store and a timeout signal (AC-2)', async () => {
    fetchMock.mockResolvedValue(json(empty));

    await listGoalProgressEvents(GOAL);

    const init = initOf();
    expect(Object.fromEntries(new Headers(init.headers))).toEqual({
      authorization: 'Bearer ACCESS',
    });
    expect(init.cache).toBe('no-store');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('passes a token failure through without calling the api (AC-5)', async () => {
    const failure = { ok: false, status: 401, error: { code: 'session_missing' } } as const;
    liveToken.mockResolvedValue(failure);

    await expect(listGoalProgressEvents(GOAL)).resolves.toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('listGoalProgressEvents answers (AC-2, AC-5)', () => {
  it('drops weekStart and every other extra field, keeps the order, nextCursor and totalCount (AC-2)', async () => {
    fetchMock.mockResolvedValue(
      json({
        items: [apiEvent(2, { note: null, finalized: true }), apiEvent(1)],
        nextCursor: 'C1',
        totalCount: 14,
      }),
    );

    await expect(listGoalProgressEvents(GOAL)).resolves.toEqual({
      ok: true,
      data: {
        items: [trimmed(2, { note: null, finalized: true }), trimmed(1)],
        nextCursor: 'C1',
        totalCount: 14,
      },
    });
  });

  it.each([
    ['a non-object body', 'x'],
    ['no items', { nextCursor: null, totalCount: 0 }],
    ['a bad nextCursor', { items: [], nextCursor: 1, totalCount: 0 }],
    ['no totalCount', { items: [], nextCursor: null }],
    ['a text totalCount', { items: [], nextCursor: null, totalCount: '0' }],
    [
      'an item with no id',
      { items: [apiEvent(1, { id: undefined })], nextCursor: null, totalCount: 1 },
    ],
    [
      'a text newProgress',
      { items: [apiEvent(1, { newProgress: '72' })], nextCursor: null, totalCount: 1 },
    ],
    [
      'no previousProgress',
      { items: [apiEvent(1, { previousProgress: undefined })], nextCursor: null, totalCount: 1 },
    ],
    ['a numeric note', { items: [apiEvent(1, { note: 3 })], nextCursor: null, totalCount: 1 }],
    [
      'no occurredAt',
      { items: [apiEvent(1, { occurredAt: undefined })], nextCursor: null, totalCount: 1 },
    ],
    [
      'no timeZone',
      { items: [apiEvent(1, { timeZone: undefined })], nextCursor: null, totalCount: 1 },
    ],
    [
      'a non-boolean finalized',
      { items: [apiEvent(1, { finalized: 'no' })], nextCursor: null, totalCount: 1 },
    ],
  ])('returns unexpected for %s (AC-2)', async (_name, body) => {
    fetchMock.mockResolvedValue(json(body));

    await expect(listGoalProgressEvents(GOAL)).resolves.toEqual(unexpected);
  });

  it('returns unexpected for a non-JSON 200 body (AC-2)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    await expect(listGoalProgressEvents(GOAL)).resolves.toEqual(unexpected);
  });

  it('answers a 400 on the cursor as an expected validation failure (AC-2)', async () => {
    fetchMock.mockResolvedValue(
      json({ code: 'validation_failed', fieldErrors: { cursor: ['invalid_cursor'] } }, 400),
    );

    await expect(listGoalProgressEvents(GOAL, 'bad')).resolves.toEqual({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors: { cursor: ['invalid_cursor'] } },
    });
  });

  it('treats a 400 on any other field (limit) as unexpected (AC-2)', async () => {
    fetchMock.mockResolvedValue(
      json({ code: 'validation_failed', fieldErrors: { limit: ['max'] } }, 400),
    );

    await expect(listGoalProgressEvents(GOAL)).resolves.toEqual(unexpected);
  });

  it.each(['session_invalid', 'session_expired'])(
    'maps a 401 %s to that failure (AC-5)',
    async (code) => {
      fetchMock.mockResolvedValue(json({ code }, 401));

      await expect(listGoalProgressEvents(GOAL)).resolves.toEqual({
        ok: false,
        status: 401,
        error: { code },
      });
    },
  );

  it.each([
    ['a 403 forbidden', () => fetchMock.mockResolvedValue(json({ code: 'forbidden' }, 403))],
    [
      'a 404 goal_not_found',
      () => fetchMock.mockResolvedValue(json({ code: 'goal_not_found' }, 404)),
    ],
    ['a 500', () => fetchMock.mockResolvedValue(json({ code: 'unexpected' }, 500))],
    ['a rejection', () => fetchMock.mockRejectedValue(new TypeError('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'))],
  ])('returns unexpected for %s, never throws and never retries (AC-2)', async (_name, arrange) => {
    arrange();

    await expect(listGoalProgressEvents(GOAL)).resolves.toEqual(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('logs nothing for a success or a failure (AC-2)', async () => {
    fetchMock.mockResolvedValueOnce(
      json({ items: [apiEvent(1)], nextCursor: null, totalCount: 1 }),
    );
    await listGoalProgressEvents(GOAL);
    fetchMock.mockRejectedValueOnce(new Error('boom'));
    await listGoalProgressEvents(GOAL);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
