// @vitest-environment node
import { createHash } from 'node:crypto';
import { deleteSessionByHash, findSessionByHash } from '@/lib/db/session-repository';
import { fakeCookies } from '@/test/fake-cookies';
import { PATCH } from './route';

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
const ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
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
const nestGoal = {
  id: ID,
  name: 'Health Plan',
  description: 'Notes',
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 40,
  deadline: '2026-06-15',
  version: 4,
  createdAt: '2026-11-26T10:00:00.000Z',
  projectId: 'p-1',
  project: { id: 'p-1', name: 'Health', archived: false },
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
  nest(200, nestGoal);
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type Options = { origin?: string | null; body?: string; id?: string };
const patch = ({ origin = APP_ORIGIN, body, id = ID }: Options = {}) =>
  PATCH(
    new Request(`${APP_ORIGIN}/api/goals/${id}`, {
      method: 'PATCH',
      headers: { ...(origin !== null && { Origin: origin }), 'Content-Type': 'application/json' },
      body,
    }),
    { params: Promise.resolve({ id }) },
  );
const json = (value: unknown) => JSON.stringify(value);
const valid = {
  name: 'Health  Plan',
  priority: 'P1',
  description: ' Notes ',
  deadline: '2026-06-15',
  version: 3,
};
const nestCall = () => fetchMock.mock.calls[0] as [string, RequestInit];
const calledWith = () => JSON.parse(nestCall()[1].body as string) as Record<string, unknown>;

describe('PATCH /api/goals/[id] origin (AC-2)', () => {
  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
    ['Origin null', 'null'],
  ])('answers 403 origin_not_allowed for %s and does nothing else', async (_name, origin) => {
    const response = await patch({ origin, body: json(valid) });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
    expect(findSessionByHash).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });
});

describe('PATCH /api/goals/[id] forwarding (AC-2)', () => {
  it('calls NestJS once at the awaited id path with the stored access token', async () => {
    await patch({ body: json(valid) });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = nestCall();
    expect(url).toBe(`http://localhost:3001/api/v1/goals/${ID}`);
    expect(init.method).toBe('PATCH');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(JSON.stringify([...new Headers(init.headers).entries()])).not.toContain('REFRESH');
  });

  it('rebuilds the body from the parsed name, description, priority, deadline and version', async () => {
    await patch({ body: json(valid) });

    expect(calledWith()).toEqual({
      name: 'Health Plan',
      description: 'Notes',
      priority: 'P1',
      deadline: '2026-06-15',
      version: 3,
    });
  });

  it('never lets projectId, status, progress or any other browser key reach NestJS', async () => {
    await patch({
      body: json({
        ...valid,
        projectId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
        workspaceId: 'w-1',
        status: 'completed',
        progress: 90,
        id: 'other',
      }),
    });

    expect(Object.keys(calledWith()).sort()).toEqual([
      'deadline',
      'description',
      'name',
      'priority',
      'version',
    ]);
  });

  it('sends a missing Description and a missing Deadline as null', async () => {
    await patch({ body: json({ name: 'Health', priority: 'P2', version: 1 }) });

    expect(calledWith()).toMatchObject({ description: null, deadline: null });
  });
});

describe('PATCH /api/goals/[id] invalid body (AC-2)', () => {
  it.each([
    ['invalid JSON', '{not json'],
    ['an empty body', ''],
    ['no body', undefined],
    ['an array', json([valid])],
    ['a string', json('x')],
    ['a body without a version', json({ name: 'Health', priority: 'P1' })],
    ['a body with version 0', json({ ...valid, version: 0 })],
  ])('answers 400 validation_failed for %s and never calls NestJS', async (_name, body) => {
    const response = await patch({ body });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'validation_failed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers 400 with the first code of each failing form field', async () => {
    const response = await patch({
      body: json({ ...valid, name: 'A', priority: 'P9', deadline: '2026-02-30' }),
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { name: ['min_length'], priority: ['is_in'], deadline: ['calendar_date'] },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('PATCH /api/goals/[id] answers (AC-2, AC-3, AC-4)', () => {
  it('answers 200 with only the id, no other NestJS field and no cookie write (AC-2)', async () => {
    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: ID });
    expect(state.jar.setCalls).toEqual([]);
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });

  it('maps 409 goal_name_taken to 409 with fieldErrors.name (AC-2)', async () => {
    nest(409, { code: 'goal_name_taken', fieldErrors: { name: ['goal_name_taken'] } });

    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      code: 'goal_name_taken',
      fieldErrors: { name: ['goal_name_taken'] },
    });
  });

  it('maps 422 goal_deadline_before_today to 422 with fieldErrors.deadline, session kept, nothing logged (US-04-21-web AC-4)', async () => {
    nest(422, {
      code: 'goal_deadline_before_today',
      fieldErrors: { deadline: ['goal_deadline_before_today'] },
    });

    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({
      code: 'goal_deadline_before_today',
      fieldErrors: { deadline: ['goal_deadline_before_today'] },
    });
    expect(state.jar.setCalls).toEqual([]);
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });

  it.each(['stale_write', 'project_archived', 'goal_archived'])(
    'maps 409 %s to 409 with that code and no session change (AC-3, AC-4)',
    async (code) => {
      nest(409, { code });

      const response = await patch({ body: json(valid) });

      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
    },
  );

  it('passes a NestJS 400 with fieldErrors through (AC-2)', async () => {
    nest(400, { code: 'validation_failed', fieldErrors: { description: ['max_length'] } });

    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { description: ['max_length'] },
    });
  });

  it.each([
    ['a 500', () => nest(500, { code: 'internal', detail: 'secret stack' })],
    ['a 403', () => nest(403, { code: 'forbidden' })],
    ['a 404', () => nest(404, { code: 'goal_not_found' })],
    [
      'a 400 on version',
      () => nest(400, { code: 'validation_failed', fieldErrors: { version: ['min'] } }),
    ],
    ['a malformed 200', () => nest(200, { name: 'no id' })],
    [
      'an unreadable body',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network failure', () => fetchMock.mockRejectedValue(new Error('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('answers 500 unexpected for %s, with no NestJS text (AC-2)', async (_name, arrange) => {
    arrange();

    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });
});

describe('PATCH /api/goals/[id] session ended (AC-2)', () => {
  it('answers 401 session_missing without a cookie, without calling NestJS, and clears the cookie', async () => {
    state.jar = fakeCookies();

    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([sessionClear]);
  });

  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS 401 %s after deleting the row and clearing the cookie',
    async (code) => {
      nest(401, { code });

      const response = await patch({ body: json(valid) });

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(SESSION_ID));
      expect(state.jar.setCalls).toEqual([sessionClear]);
    },
  );

  it('answers 500 unexpected when ending the session rejects', async () => {
    nest(401, { code: 'session_expired' });
    vi.mocked(deleteSessionByHash).mockRejectedValue(new Error('db down'));

    const response = await patch({ body: json(valid) });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });
});

describe('PATCH /api/goals/[id] privacy (AC-2)', () => {
  it.each([
    ['200', () => nest(200, nestGoal)],
    ['409', () => nest(409, { code: 'stale_write' })],
    ['500', () => nest(500, { code: 'x' })],
    ['401', () => nest(401, { code: 'session_invalid' })],
  ])('logs nothing and leaks no credential for %s', async (_name, arrange) => {
    arrange();

    const response = await patch({ body: json(valid) });

    expect(await response.text()).not.toMatch(/ACCESS|REFRESH|credential/);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
