// @vitest-environment node
import { createHash } from 'node:crypto';
import { deleteSessionByHash, findSessionByHash } from '@/lib/db/session-repository';
import { fakeCookies } from '@/test/fake-cookies';
import { NextRequest } from 'next/server';
import { GET, POST } from './route';

const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));
vi.mock('next/server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/server')>()),
  connection: async () => undefined,
}));
vi.mock('@/lib/db/session-repository', () => ({
  insertSession: vi.fn(),
  findSessionByHash: vi.fn(),
  withLockedSession: vi.fn(),
  deleteSessionByHash: vi.fn(),
  deleteLockedSession: vi.fn(),
}));

const APP_ORIGIN = 'http://localhost:3000';
const SESSION = '__Host-session';
const ID = 'S'.repeat(43);
const NOW = Date.now();
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const sessionClear = [
  SESSION,
  '',
  { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 },
];
const row = (expiresAt: Date) => ({
  idHash: sha256(ID),
  userId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
  accessToken: 'ACCESS-credential',
  refreshToken: 'REFRESH-credential',
  accessTokenExpiresAt: new Date(NOW + 900_000),
  expiresAt,
  createdAt: new Date(NOW),
});
const PROJECT_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const nestGoal = {
  id: '0190f5b8-0000-7a3b-9d4f-0a1b2c3d4e5f',
  projectId: PROJECT_ID,
  name: 'Run',
  description: 'Notes',
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 0,
  deadline: '2026-06-15',
  version: 1,
  createdAt: '2026-12-03T10:00:00.000Z',
};
const fetchMock = vi.fn<typeof fetch>();
const nest = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status, headers }),
  );

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  state.jar = fakeCookies({ [SESSION]: ID });
  vi.mocked(findSessionByHash)
    .mockReset()
    .mockResolvedValue(row(new Date(NOW + 86_400_000)));
  vi.mocked(deleteSessionByHash).mockReset();
  fetchMock.mockReset();
  nest(201, nestGoal);
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type PostOptions = { origin?: string | null; body?: string };
const post = ({ origin = APP_ORIGIN, body }: PostOptions = {}) =>
  POST(
    new Request(`${APP_ORIGIN}/api/goals`, {
      method: 'POST',
      headers: { ...(origin !== null && { Origin: origin }), 'Content-Type': 'application/json' },
      body,
    }),
  );
const json = (value: unknown) => JSON.stringify(value);
const valid = {
  name: ' Run   fast ',
  projectId: PROJECT_ID,
  priority: 'P1',
  description: ' Notes ',
  deadline: '2026-06-15',
};
const nestCall = () => fetchMock.mock.calls[0] as [string, RequestInit];
const calledWith = () => JSON.parse(nestCall()[1].body as string) as Record<string, unknown>;

describe('POST /api/goals origin (AC-7)', () => {
  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
    ['Origin null', 'null'],
  ])(
    'answers 403 origin_not_allowed for %s and does nothing else (AC-7)',
    async (_name, origin) => {
      const response = await post({ origin, body: json(valid) });

      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
      expect(findSessionByHash).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
    },
  );
});

describe('POST /api/goals forwarding (AC-7)', () => {
  it('calls NestJS once at the goals path with the stored access token (AC-7)', async () => {
    await post({ body: json(valid) });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = nestCall();
    expect(url).toBe('http://localhost:3001/api/v1/goals');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(JSON.stringify([...new Headers(init.headers).entries()])).not.toContain('REFRESH');
  });

  it('rebuilds the body from the five parsed keys (AC-7)', async () => {
    await post({ body: json(valid) });

    expect(calledWith()).toEqual({
      name: 'Run fast',
      projectId: PROJECT_ID,
      priority: 'P1',
      description: 'Notes',
      deadline: '2026-06-15',
    });
  });

  it('never lets workspaceId or any other browser key reach NestJS (AC-7)', async () => {
    await post({
      body: json({ ...valid, workspaceId: PROJECT_ID, status: 'completed', progress: 100 }),
    });

    expect(Object.keys(calledWith()).sort()).toEqual([
      'deadline',
      'description',
      'name',
      'priority',
      'projectId',
    ]);
    expect(nestCall()[1].body).not.toContain('workspaceId');
  });

  it('sends a missing Description and a missing Deadline as null (AC-7)', async () => {
    await post({ body: json({ name: 'Run', projectId: PROJECT_ID, priority: 'P2' }) });

    expect(calledWith()).toMatchObject({ description: null, deadline: null });
  });
});

describe('POST /api/goals invalid body (AC-2, AC-7)', () => {
  it.each([
    ['invalid JSON', '{not json'],
    ['an empty body', ''],
    ['no body', undefined],
    ['an array', json([valid])],
    ['a string', json('x')],
  ])('answers 400 validation_failed for %s and never calls NestJS (AC-7)', async (_name, body) => {
    const response = await post({ body });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'validation_failed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers 400 with the first code of each failing field (AC-7)', async () => {
    const response = await post({
      body: json({ name: 'A', projectId: 'x', priority: 'P9', deadline: '' }),
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: {
        name: ['min_length'],
        projectId: ['is_uuid'],
        priority: ['is_in'],
        deadline: ['calendar_date'],
      },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('POST /api/goals answers (AC-7)', () => {
  it('answers 201 with only id, projectId and name, no other NestJS field and no cookie write (AC-7)', async () => {
    const response = await post({ body: json(valid) });

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      id: nestGoal.id,
      projectId: PROJECT_ID,
      name: 'Run',
    });
    expect(state.jar.setCalls).toEqual([]);
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });

  it('maps 409 goal_name_taken to 409 with fieldErrors.name (AC-3, AC-7)', async () => {
    nest(409, { code: 'goal_name_taken', fieldErrors: { name: ['goal_name_taken'] } });

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      code: 'goal_name_taken',
      fieldErrors: { name: ['goal_name_taken'] },
    });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });

  it('maps 422 goal_deadline_before_today to 422 with fieldErrors.deadline, session kept, nothing logged (US-04-21-web AC-4)', async () => {
    nest(422, {
      code: 'goal_deadline_before_today',
      fieldErrors: { deadline: ['goal_deadline_before_today'] },
    });

    const response = await post({ body: json(valid) });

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

  it('maps 409 project_archived to 409 with its code only (AC-3, AC-7)', async () => {
    nest(409, { code: 'project_archived' });

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code: 'project_archived' });
  });

  it('passes a NestJS 400 with fieldErrors through (AC-2, AC-7)', async () => {
    nest(400, { code: 'validation_failed', fieldErrors: { description: ['max_length'] } });

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { description: ['max_length'] },
    });
  });

  it.each([
    ['a 500', () => nest(500, { code: 'internal_error', detail: 'secret stack' })],
    ['a 403', () => nest(403, { code: 'forbidden' })],
    ['a 404', () => nest(404, { code: 'project_not_found' })],
    ['a malformed 201', () => nest(201, { name: 'no id' })],
    [
      'an unreadable body',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network failure', () => fetchMock.mockRejectedValue(new Error('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('answers 500 unexpected for %s, with no NestJS text (AC-3, AC-7)', async (_name, arrange) => {
    arrange();

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });
});

describe('POST /api/goals session ended (AC-3, AC-7)', () => {
  it('answers 401 session_missing without a cookie, without calling NestJS, and clears the cookie (AC-7)', async () => {
    state.jar = fakeCookies();

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([sessionClear]);
  });

  it('answers 401 session_expired for a cookie with no row and ends the session (AC-7)', async () => {
    vi.mocked(findSessionByHash).mockResolvedValue(null);

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(ID));
  });

  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS 401 %s after deleting the row and clearing the cookie (AC-3, AC-7)',
    async (code) => {
      nest(401, { code });

      const response = await post({ body: json(valid) });

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(ID));
      expect(state.jar.setCalls).toEqual([sessionClear]);
    },
  );

  it('answers 500 unexpected when ending the session rejects (AC-7)', async () => {
    nest(401, { code: 'session_expired' });
    vi.mocked(deleteSessionByHash).mockRejectedValue(new Error('db down'));

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });
});

describe('POST /api/goals privacy (AC-7)', () => {
  it.each([
    ['201', () => nest(201, nestGoal)],
    [
      '409',
      () => nest(409, { code: 'goal_name_taken', fieldErrors: { name: ['goal_name_taken'] } }),
    ],
    ['500', () => nest(500, { code: 'x' })],
    ['401', () => nest(401, { code: 'session_invalid' })],
  ])('logs nothing and leaks no credential or Goal text for %s (AC-7)', async (_name, arrange) => {
    arrange();

    const response = await post({ body: json(valid) });

    expect(await response.text()).not.toMatch(/ACCESS|REFRESH|credential/);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});

describe('GET /api/goals (US-03-16-web)', () => {
  const PROJECT = '0f8fad5b-d9cb-469f-a165-70867728950e';
  const nestProject = (id: string) => ({
    id,
    name: 'Health Plan',
    description: null,
    priority: 'P1',
    status: 'active',
  });
  const nestListGoal = (n: number) => ({
    ...nestGoal,
    id: `g-${n}`,
    name: `Goal ${n}`,
    project: { id: PROJECT, name: 'Health Plan', archived: false, extra: 'dropped' },
  });
  const page = { items: [nestListGoal(1)], nextCursor: 'CUR-2' };
  type Reply = () => Response | Promise<Response>;
  const reply =
    (status: number, body?: unknown): Reply =>
    () =>
      new Response(body === undefined ? null : JSON.stringify(body), { status });
  let goalsReply: Reply;
  let projectsReply: Reply;
  const get = (query = '') => GET(new NextRequest(`${APP_ORIGIN}/api/goals${query}`));
  const callsTo = (path: string) =>
    fetchMock.mock.calls
      .map(([input]) => new URL(String(input)))
      .filter((url) => url.pathname === path);
  const goalsCall = () => callsTo('/api/v1/goals')[0] as URL;

  beforeEach(() => {
    goalsReply = reply(200, page);
    projectsReply = reply(200, { items: [nestProject(PROJECT)], nextCursor: null });
    fetchMock.mockReset().mockImplementation(async (input) => {
      const { pathname } = new URL(String(input));
      return pathname === '/api/v1/projects' ? projectsReply() : goalsReply();
    });
  });

  it('calls NestJS once with the stored access token and fixes limit=50 (AC-1)', async () => {
    await get();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe('GET');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(Object.fromEntries(goalsCall().searchParams)).toEqual({ view: 'active', limit: '50' });
  });

  it('ignores a browser limit and any unknown key (AC-1)', async () => {
    await get('?limit=100&workspaceId=x&view=archived');

    expect(Object.fromEntries(goalsCall().searchParams)).toEqual({ view: 'archived', limit: '50' });
  });

  it('rebuilds the query from the parsed filters, priority as P<n> (AC-3)', async () => {
    await get(`?view=all&status=completed&priority=2&projectId=${PROJECT}`);

    expect(Object.fromEntries(goalsCall().searchParams)).toEqual({
      view: 'all',
      status: 'completed',
      priority: 'P2',
      projectId: PROJECT,
      limit: '50',
    });
  });

  it('drops an invalid filter value instead of sending it (AC-3)', async () => {
    await get('?view=nope&status=x&priority=9&projectId=junk');

    expect(Object.fromEntries(goalsCall().searchParams)).toEqual({ view: 'active', limit: '50' });
  });

  it('forwards the cursor (AC-2)', async () => {
    await get('?cursor=CUR-2');

    expect(goalsCall().searchParams.get('cursor')).toBe('CUR-2');
  });

  it.each([
    ['an empty cursor', '?cursor='],
    ['a repeated cursor', '?cursor=a&cursor=b'],
  ])(
    'answers 400 invalid_cursor for %s and never calls NestJS (AC-2, AC-4)',
    async (_name, query) => {
      const response = await get(query);

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        code: 'validation_failed',
        fieldErrors: { cursor: ['invalid_cursor'] },
      });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('maps a NestJS 400 on the cursor to 400 with the same field error (AC-4)', async () => {
    goalsReply = reply(400, {
      code: 'validation_failed',
      fieldErrors: { cursor: ['invalid_cursor'] },
    });

    const response = await get('?cursor=bad');

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { cursor: ['invalid_cursor'] },
    });
  });

  it('answers 200 with only what a row reads and nextCursor, no store (AC-1, NFR-001)', async () => {
    const response = await get();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({
      items: [
        {
          id: 'g-1',
          name: 'Goal 1',
          priority: 'P1',
          status: 'active',
          archived: false,
          progress: 0,
          project: { name: 'Health Plan', archived: false },
        },
      ],
      nextCursor: 'CUR-2',
    });
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers the last page with a null nextCursor (AC-2)', async () => {
    goalsReply = reply(200, { items: [], nextCursor: null });

    expect(await (await get()).json()).toEqual({ items: [], nextCursor: null });
  });

  it('reads the Projects only when a projectId is asked for (AC-3)', async () => {
    await get('?view=all&status=active');

    expect(callsTo('/api/v1/projects')).toHaveLength(0);
  });

  it('with a projectId reads all Projects once, then forwards the known id (AC-3)', async () => {
    await get(`?projectId=${PROJECT}`);

    expect(callsTo('/api/v1/projects')).toHaveLength(1);
    expect(callsTo('/api/v1/projects')[0]?.searchParams.get('status')).toBe('all');
    expect(goalsCall().searchParams.get('projectId')).toBe(PROJECT);
  });

  it('drops a projectId no Project has (AC-3, D-03-20)', async () => {
    await get('?projectId=11111111-1111-4111-8111-111111111111');

    expect(goalsCall().searchParams.has('projectId')).toBe(false);
  });

  it('sends the Project option id for an uppercase id in the URL (AC-3)', async () => {
    await get(`?projectId=${PROJECT.toUpperCase()}`);

    expect(goalsCall().searchParams.get('projectId')).toBe(PROJECT);
  });

  it('forwards a Project created after the list was shown, as the fresh read has it (AC-3)', async () => {
    const created = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
    projectsReply = reply(200, {
      items: [nestProject(PROJECT), nestProject(created)],
      nextCursor: null,
    });

    await get(`?projectId=${created}`);

    expect(goalsCall().searchParams.get('projectId')).toBe(created);
  });

  it.each([
    ['session_expired', 401, 401],
    ['session_invalid', 401, 401],
  ])(
    'answers the Projects read 401 %s as 401 and never widens to every Goal (AC-3, AC-5)',
    async (code, nestStatus, status) => {
      projectsReply = reply(nestStatus, { code });

      const response = await get(`?projectId=${PROJECT}`);

      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({ code });
      expect(callsTo('/api/v1/goals')).toHaveLength(0);
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
    },
  );

  it('answers 500 unexpected when the Projects read fails otherwise, never dropping the id (AC-3)', async () => {
    projectsReply = reply(500, { code: 'internal_error' });

    const response = await get(`?projectId=${PROJECT}`);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(callsTo('/api/v1/goals')).toHaveLength(0);
  });

  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS 401 %s with no endSession and no cookie change (AC-5)',
    async (code) => {
      goalsReply = reply(401, { code });

      const response = await get();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
    },
  );

  it('answers 401 session_missing without a cookie, without NestJS, with no cookie change (AC-5)', async () => {
    state.jar = fakeCookies();

    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers 401 session_expired for a cookie with no row, without deleting anything (AC-5)', async () => {
    vi.mocked(findSessionByHash).mockResolvedValue(null);

    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it.each([
    ['a 500', () => (goalsReply = reply(500, { code: 'internal_error', detail: 'secret stack' }))],
    ['a 403', () => (goalsReply = reply(403, { code: 'forbidden' }))],
    [
      'a 400 that is not a cursor error',
      () =>
        (goalsReply = reply(400, { code: 'validation_failed', fieldErrors: { limit: ['max'] } })),
    ],
    ['a malformed 200', () => (goalsReply = reply(200, { items: 'x', nextCursor: null }))],
    ['an unreadable body', () => (goalsReply = () => new Response('<html>', { status: 502 }))],
    ['a network failure', () => (goalsReply = () => Promise.reject(new Error('network')))],
    [
      'a timeout',
      () => (goalsReply = () => Promise.reject(new DOMException('slow', 'TimeoutError'))),
    ],
  ])('answers 500 unexpected for %s, with no NestJS text (AC-4, AC-8)', async (_name, arrange) => {
    arrange();

    const response = await get();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });

  it('logs nothing and leaks no credential (AC-5)', async () => {
    const response = await get(`?projectId=${PROJECT}`);

    expect(await response.text()).not.toMatch(/ACCESS|REFRESH|credential/);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });

  it('needs no Origin: a GET is not same-origin guarded (AC-1)', async () => {
    const response = await get();

    expect(response.status).toBe(200);
  });
});
