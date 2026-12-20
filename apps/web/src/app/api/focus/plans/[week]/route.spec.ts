// @vitest-environment node
import { createHash } from 'node:crypto';
import { deleteSessionByHash, findSessionByHash } from '@/lib/db/session-repository';
import { fakeCookies } from '@/test/fake-cookies';
import { POST, PUT } from './route';

const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));
vi.mock('next/server', () => ({ connection: async () => undefined }));
vi.mock('@/lib/db/session-repository', () => ({
  insertSession: vi.fn(),
  findSessionByHash: vi.fn(),
  withLockedSession: vi.fn(),
  deleteSessionByHash: vi.fn(),
  deleteLockedSession: vi.fn(),
}));

const APP_ORIGIN = 'http://localhost:3000';
const SESSION = '__Host-session';
const SESSION_ID = 'S'.repeat(43);
const WEEK = '2026-11-23';
const NOW = Date.now();
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const sessionClear = [
  SESSION,
  '',
  { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 },
];
const row = (expiresAt: Date) => ({
  idHash: sha256(SESSION_ID),
  userId: '0190f5b8-0000-7a3b-9d4f-0a1b2c3d4e5f',
  accessToken: 'ACCESS-credential',
  refreshToken: 'REFRESH-credential',
  accessTokenExpiresAt: new Date(NOW + 900_000),
  expiresAt,
  createdAt: new Date(NOW),
});
const nestPlan = {
  weekStart: WEEK,
  timeZone: 'Europe/Kyiv',
  plan: {
    version: 1,
    originalVersion: 1,
    confirmedAt: '2026-11-24T08:00:00Z',
    goals: [
      {
        goalId: 'goal-1',
        name: 'Read books',
        plannedAttention: 60,
        completed: false,
        archived: false,
        causesNeedsReview: false,
        project: { id: 'p-1', name: 'Learning', archived: false },
      },
    ],
    totalPlannedAttention: 60,
    unallocated: 40,
    needsReview: true,
    needsReviewReasons: ['unallocated'],
  },
};
const fetchMock = vi.fn<typeof fetch>();
const nest = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  state.jar = fakeCookies({ [SESSION]: SESSION_ID });
  vi.mocked(findSessionByHash)
    .mockReset()
    .mockResolvedValue(row(new Date(NOW + 86_400_000)));
  vi.mocked(deleteSessionByHash).mockReset();
  fetchMock.mockReset();
  nest(201, nestPlan);
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type Options = { origin?: string | null; body?: string; week?: string };
const post = ({ origin = APP_ORIGIN, body, week = WEEK }: Options = {}) =>
  POST(
    new Request(`${APP_ORIGIN}/api/focus/plans/${week}`, {
      method: 'POST',
      headers: { ...(origin !== null && { Origin: origin }), 'Content-Type': 'application/json' },
      body,
    }),
    { params: Promise.resolve({ week }) },
  );
const json = (value: unknown) => JSON.stringify(value);
const valid = { version: 0, goals: [{ goalId: 'goal-2', plannedAttention: 30 }] };
const nestCall = () => fetchMock.mock.calls[0] as [string, RequestInit];
const calledWith = () => JSON.parse(nestCall()[1].body as string) as Record<string, unknown>;
const quiet = () => {
  for (const method of ['log', 'info', 'warn', 'error'] as const) {
    expect(console[method]).not.toHaveBeenCalled();
  }
};

describe('POST /api/focus/plans/[week] origin (US-06-02-web AC-3)', () => {
  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
    ['Origin null', 'null'],
  ])('answers 403 origin_not_allowed for %s and does nothing else', async (_name, origin) => {
    const response = await post({ origin, body: json(valid) });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
    expect(findSessionByHash).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });
});

describe('POST /api/focus/plans/[week] forwarding (AC-3)', () => {
  it('calls NestJS once at the awaited week plan path with the stored access token', async () => {
    await post({ body: json(valid) });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = nestCall();
    expect(url).toBe(`http://localhost:3001/api/v1/focus/plans/${WEEK}`);
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(JSON.stringify([...new Headers(init.headers).entries()])).not.toContain('REFRESH');
  });

  it('rebuilds the body as version and goals in order and drops every other key', async () => {
    await post({
      body: json({
        version: 0,
        weekStart: 'x',
        status: 'confirmed',
        goals: [
          { goalId: 'goal-2', plannedAttention: 30, name: 'x' },
          { goalId: 'goal-1', plannedAttention: '5%' },
        ],
      }),
    });

    expect(calledWith()).toEqual({
      version: 0,
      goals: [
        { goalId: 'goal-2', plannedAttention: 30 },
        { goalId: 'goal-1', plannedAttention: '5%' },
      ],
    });
  });

  it('keeps a week with a slash as one encoded path segment (AC-3)', async () => {
    await post({ body: json(valid), week: 'a/b?c' });

    expect(nestCall()[0]).toBe('http://localhost:3001/api/v1/focus/plans/a%2Fb%3Fc');
  });
});

describe('POST /api/focus/plans/[week] invalid body (AC-3)', () => {
  it.each([
    ['invalid JSON', '{not json'],
    ['an empty body', ''],
    ['no body', undefined],
    ['an array', json([valid])],
    ['no version', json({ goals: [] })],
    ['a fractional version', json({ ...valid, version: 0.5 })],
    ['no goals', json({ version: 0 })],
    ['a goal without goalId', json({ version: 0, goals: [{ plannedAttention: 5 }] })],
    [
      'a null plannedAttention',
      json({ version: 0, goals: [{ goalId: 'g', plannedAttention: null }] }),
    ],
  ])('answers 400 validation_failed for %s and never calls NestJS', async (_name, body) => {
    const response = await post({ body });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'validation_failed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('POST /api/focus/plans/[week] answers (AC-3, AC-4, AC-5)', () => {
  it('answers 201 with an empty body, no NestJS field and no cookie write (AC-3, D-06-25)', async () => {
    const response = await post({ body: json(valid) });

    expect(response.status).toBe(201);
    expect(await response.text()).toBe('');
    expect(state.jar.setCalls).toEqual([]);
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    quiet();
  });

  it('answers 409 { code: stale_write } and keeps the session (AC-5)', async () => {
    nest(409, { code: 'stale_write', detail: 'secret stack' });

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code: 'stale_write' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
    quiet();
  });

  it.each([
    ['a 500', () => nest(500, { code: 'internal', detail: 'secret stack' })],
    [
      'a 400 with field errors',
      () =>
        nest(400, {
          code: 'validation_failed',
          fieldErrors: { 'goals.0.plannedAttention': ['min'] },
        }),
    ],
    ['a 403', () => nest(403, { code: 'forbidden' })],
    ['a 404', () => nest(404, { code: 'goal_not_found' })],
    ['a 409 goal_archived', () => nest(409, { code: 'goal_archived' })],
    ['a 422', () => nest(422, { code: 'unprocessable' })],
    ['a 201 with plan null', () => nest(201, { weekStart: WEEK, timeZone: 'UTC', plan: null })],
    ['a malformed 201', () => nest(201, { name: 'no plan' })],
    [
      'an unreadable body',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network failure', () => fetchMock.mockRejectedValue(new Error('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])(
    'answers 500 unexpected for %s, with no NestJS text and the session kept',
    async (_n, arrange) => {
      arrange();

      const response = await post({ body: json(valid) });

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ code: 'unexpected' });
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
      quiet();
    },
  );
});

describe('POST /api/focus/plans/[week] lifecycle refusals (US-06-04-web AC-4, AC-5)', () => {
  it.each([
    [409, 'week_finalized'],
    [422, 'week_in_past'],
    [422, 'week_beyond_planning_range'],
  ])(
    'answers %i { code: %s } with no NestJS text and keeps the session (AC-5)',
    async (status, code) => {
      nest(status, { code, detail: 'secret stack' });

      const response = await post({ body: json(valid) });

      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
      quiet();
    },
  );

  it.each(['project_archived', 'goal_archived', 'goal_completed'])(
    'answers 409 { code, fieldErrors } for a refused Goal %s and keeps the session (AC-4)',
    async (code) => {
      const fieldErrors = { 'goals.0.goalId': [code] };
      nest(409, { code, fieldErrors, detail: 'secret stack' });

      const response = await post({ body: json(valid) });

      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({ code, fieldErrors });
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
      quiet();
    },
  );

  it('answers 500 unexpected when the refused Goal index is past the sent Goals (AC-4)', async () => {
    nest(409, { code: 'goal_archived', fieldErrors: { 'goals.1.goalId': ['goal_archived'] } });

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });
});

describe('POST /api/focus/plans/[week] session ended (AC-5)', () => {
  it('answers 401 session_missing without a cookie, without calling NestJS, and clears the cookie', async () => {
    state.jar = fakeCookies();

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([sessionClear]);
  });

  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS 401 %s after deleting the row and clearing the cookie',
    async (code) => {
      nest(401, { code });

      const response = await post({ body: json(valid) });

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(SESSION_ID));
      expect(state.jar.setCalls).toEqual([sessionClear]);
    },
  );

  it('answers 500 unexpected when ending the session rejects', async () => {
    nest(401, { code: 'session_expired' });
    vi.mocked(deleteSessionByHash).mockRejectedValue(new Error('db down'));

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });
});

describe('POST /api/focus/plans/[week] privacy (AC-3)', () => {
  it.each([
    ['201', () => nest(201, nestPlan)],
    ['409', () => nest(409, { code: 'stale_write' })],
    ['500', () => nest(500, { code: 'x' })],
    ['401', () => nest(401, { code: 'session_invalid' })],
  ])('logs nothing and leaks no credential for %s', async (_name, arrange) => {
    arrange();

    const response = await post({ body: json(valid) });

    expect(await response.text()).not.toMatch(/ACCESS|REFRESH|credential/);
    quiet();
  });
});

describe('PUT /api/focus/plans/[week] (US-06-07-web AC-2, AC-5, AC-6)', () => {
  const putBody = { version: 2, goals: [{ goalId: 'goal-2', plannedAttention: 30 }] };
  const put = ({ origin = APP_ORIGIN, body, week = WEEK }: Options = {}) =>
    PUT(
      new Request(`${APP_ORIGIN}/api/focus/plans/${week}`, {
        method: 'PUT',
        headers: { ...(origin !== null && { Origin: origin }), 'Content-Type': 'application/json' },
        body,
      }),
      { params: Promise.resolve({ week }) },
    );

  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
    ['Origin null', 'null'],
  ])(
    'answers 403 origin_not_allowed for %s and does nothing else (AC-2)',
    async (_name, origin) => {
      const response = await put({ origin, body: json(putBody) });

      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
      expect(findSessionByHash).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['invalid JSON', '{not json'],
    ['no body', undefined],
    ['version 0', json({ ...putBody, version: 0 })],
    ['a fractional version', json({ ...putBody, version: 1.5 })],
    ['a string version', json({ ...putBody, version: '2' })],
    ['no goals', json({ version: 2 })],
  ])('answers 400 validation_failed for %s and never calls NestJS (AC-2)', async (_n, body) => {
    const response = await put({ body });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'validation_failed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('calls NestJS once with PUT at the encoded week path, the stored token and a rebuilt body (AC-2)', async () => {
    nest(200, nestPlan);

    await put({
      body: json({ ...putBody, weekStart: 'x', goals: [{ ...putBody.goals[0], name: 'x' }] }),
      week: 'a/b?c',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = nestCall();
    expect(url).toBe('http://localhost:3001/api/v1/focus/plans/a%2Fb%3Fc');
    expect(init.method).toBe('PUT');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(calledWith()).toEqual(putBody);
  });

  it('answers 200 with an empty body, no NestJS field and no cookie write (AC-2, Q2)', async () => {
    nest(200, nestPlan);

    const response = await put({ body: json(putBody) });

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('');
    expect(state.jar.setCalls).toEqual([]);
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    quiet();
  });

  it('answers 409 { code: stale_write } and keeps the session (AC-5)', async () => {
    nest(409, { code: 'stale_write', detail: 'secret stack' });

    const response = await put({ body: json(putBody) });

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code: 'stale_write' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    quiet();
  });

  it.each([
    [409, 'week_finalized'],
    [422, 'week_in_past'],
    [422, 'week_beyond_planning_range'],
  ])('answers %i { code: %s } without NestJS text (AC-6)', async (status, code) => {
    nest(status, { code, detail: 'secret stack' });

    const response = await put({ body: json(putBody) });

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ code });
  });

  it.each(['project_archived', 'goal_archived', 'goal_completed'])(
    'answers 409 { code, fieldErrors } for a refused Goal %s (AC-6)',
    async (code) => {
      const fieldErrors = { 'goals.0.goalId': [code] };
      nest(409, { code, fieldErrors, detail: 'secret stack' });

      const response = await put({ body: json(putBody) });

      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({ code, fieldErrors });
    },
  );

  it.each([
    ['a 500', () => nest(500, { code: 'internal' })],
    ['a 404 goal_not_found', () => nest(404, { code: 'goal_not_found' })],
    ['a 200 with plan null', () => nest(200, { weekStart: WEEK, timeZone: 'UTC', plan: null })],
    ['a network failure', () => fetchMock.mockRejectedValue(new Error('network'))],
  ])('answers 500 unexpected for %s, session kept (AC-6)', async (_n, arrange) => {
    arrange();

    const response = await put({ body: json(putBody) });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    quiet();
  });

  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS 401 %s after deleting the row and clearing the cookie (AC-6)',
    async (code) => {
      nest(401, { code });

      const response = await put({ body: json(putBody) });

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(SESSION_ID));
      expect(state.jar.setCalls).toEqual([sessionClear]);
    },
  );
});
