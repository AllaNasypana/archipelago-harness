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
const nestProject = {
  id: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
  name: 'Health Plan',
  description: 'Notes',
  priority: 'P1',
  status: 'active',
  version: 1,
  createdAt: '2026-11-26T10:00:00.000Z',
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
  nest(201, nestProject);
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
    new Request(`${APP_ORIGIN}/api/projects`, {
      method: 'POST',
      headers: { ...(origin !== null && { Origin: origin }), 'Content-Type': 'application/json' },
      body,
    }),
  );
const json = (value: unknown) => JSON.stringify(value);
const valid = { name: 'Health  Plan', priority: 'P1', description: ' Notes ' };
const nestCall = () => fetchMock.mock.calls[0] as [string, RequestInit];
const calledWith = () => JSON.parse(nestCall()[1].body as string) as Record<string, unknown>;

describe('POST /api/projects origin (AC-6)', () => {
  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
    ['Origin null', 'null'],
  ])(
    'answers 403 origin_not_allowed for %s and does nothing else (AC-6)',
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

describe('POST /api/projects forwarding (AC-6)', () => {
  it('calls NestJS once at the projects path with the stored access token (AC-6)', async () => {
    await post({ body: json(valid) });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = nestCall();
    expect(url).toBe('http://localhost:3001/api/v1/projects');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(JSON.stringify([...new Headers(init.headers).entries()])).not.toContain('REFRESH');
  });

  it('rebuilds the body from the parsed name, description and priority (AC-6)', async () => {
    await post({ body: json(valid) });

    expect(calledWith()).toEqual({ name: 'Health Plan', description: 'Notes', priority: 'P1' });
  });

  it('never lets workspaceId or any other browser key reach NestJS (AC-6)', async () => {
    await post({
      body: json({
        ...valid,
        workspaceId: '0190f5b8-0000-7a3b-9d4f-0a1b2c3d4e5f',
        status: 'archived',
        userId: 'u',
      }),
    });

    expect(Object.keys(calledWith()).sort()).toEqual(['description', 'name', 'priority']);
    expect(nestCall()[1].body).not.toContain('workspaceId');
  });

  it('sends a missing Description as null (AC-6)', async () => {
    await post({ body: json({ name: 'Health', priority: 'P2' }) });

    expect(calledWith()).toMatchObject({ name: 'Health', priority: 'P2', description: null });
  });
});

describe('POST /api/projects invalid body (AC-2, AC-6)', () => {
  it.each([
    ['invalid JSON', '{not json'],
    ['an empty body', ''],
    ['no body', undefined],
    ['an array', json([valid])],
    ['a string', json('x')],
  ])('answers 400 validation_failed for %s and never calls NestJS (AC-6)', async (_name, body) => {
    const response = await post({ body });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'validation_failed' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers 400 with the first code of each failing field (AC-6)', async () => {
    const response = await post({ body: json({ name: 'A', priority: 'P9' }) });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { name: ['min_length'], priority: ['is_in'] },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('POST /api/projects answers (AC-6)', () => {
  it('answers 201 with only id and name, no other NestJS field and no cookie write (AC-6)', async () => {
    const response = await post({ body: json(valid) });

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ id: nestProject.id, name: 'Health Plan' });
    expect(state.jar.setCalls).toEqual([]);
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });

  it('maps 409 project_name_taken to 409 with fieldErrors.name (AC-4, AC-6)', async () => {
    nest(409, { code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } });

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      code: 'project_name_taken',
      fieldErrors: { name: ['project_name_taken'] },
    });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });

  it('passes a NestJS 400 with fieldErrors through (AC-2, AC-6)', async () => {
    nest(400, { code: 'validation_failed', fieldErrors: { description: ['max_length'] } });

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { description: ['max_length'] },
    });
  });

  it.each([
    ['a 500', () => nest(500, { code: 'internal', detail: 'secret stack' })],
    ['a 403', () => nest(403, { code: 'forbidden' })],
    ['a 404', () => nest(404, { code: 'not_found' })],
    ['a malformed 201', () => nest(201, { name: 'no id' })],
    [
      'an unreadable body',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network failure', () => fetchMock.mockRejectedValue(new Error('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('answers 500 unexpected for %s, with no NestJS text (AC-5, AC-6)', async (_name, arrange) => {
    arrange();

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });
});

describe('POST /api/projects session ended (AC-5, AC-6)', () => {
  it('answers 401 session_missing without a cookie, without calling NestJS, and clears the cookie (AC-6)', async () => {
    state.jar = fakeCookies();

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([sessionClear]);
  });

  it('answers 401 session_expired for a cookie with no row and ends the session (AC-6)', async () => {
    vi.mocked(findSessionByHash).mockResolvedValue(null);

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(ID));
  });

  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS 401 %s after deleting the row and clearing the cookie (AC-5, AC-6)',
    async (code) => {
      nest(401, { code });

      const response = await post({ body: json(valid) });

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(ID));
      expect(state.jar.setCalls).toEqual([sessionClear]);
    },
  );

  it('answers 500 unexpected when ending the session rejects (AC-6)', async () => {
    nest(401, { code: 'session_expired' });
    vi.mocked(deleteSessionByHash).mockRejectedValue(new Error('db down'));

    const response = await post({ body: json(valid) });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });
});

describe('POST /api/projects privacy (AC-6)', () => {
  it.each([
    ['201', () => nest(201, nestProject)],
    [
      '409',
      () =>
        nest(409, { code: 'project_name_taken', fieldErrors: { name: ['project_name_taken'] } }),
    ],
    ['500', () => nest(500, { code: 'x' })],
    ['401', () => nest(401, { code: 'session_invalid' })],
  ])(
    'logs nothing and leaks no credential or Project text for %s (AC-6)',
    async (_name, arrange) => {
      arrange();

      const response = await post({ body: json(valid) });

      expect(await response.text()).not.toMatch(/ACCESS|REFRESH|credential/);
      for (const method of ['log', 'info', 'warn', 'error'] as const) {
        expect(console[method]).not.toHaveBeenCalled();
      }
    },
  );
});

describe('GET /api/projects (US-03-17-web)', () => {
  const nestListProject = (n: number) => ({
    ...nestProject,
    id: `p-${n}`,
    name: `Project ${n}`,
    extra: 'dropped',
  });
  const page = { items: [nestListProject(1), nestListProject(2)], nextCursor: 'CUR-2' };
  const counts = { items: [{ projectId: 'p-1', goalCount: 4 }] };
  type Reply = () => Response | Promise<Response>;
  const reply =
    (status: number, body?: unknown): Reply =>
    () =>
      new Response(body === undefined ? null : JSON.stringify(body), { status });
  let projectsReply: Reply;
  let countsReply: Reply;
  const get = (query = '') => GET(new NextRequest(`${APP_ORIGIN}/api/projects${query}`));
  const callsTo = (path: string) =>
    fetchMock.mock.calls
      .map(([input]) => new URL(String(input)))
      .filter((url) => url.pathname === path);
  const projectsCall = () => callsTo('/api/v1/projects')[0] as URL;

  beforeEach(() => {
    projectsReply = reply(200, page);
    countsReply = reply(200, counts);
    fetchMock.mockReset().mockImplementation(async (input) => {
      const { pathname } = new URL(String(input));
      return pathname === '/api/v1/goals/counts' ? countsReply() : projectsReply();
    });
  });

  it('reads one Projects page and the counts once each, with the stored access token (AC-7)', async () => {
    await get();

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(callsTo('/api/v1/projects')).toHaveLength(1);
    expect(callsTo('/api/v1/goals/counts')).toHaveLength(1);
    for (const [, init] of fetchMock.mock.calls as [string, RequestInit][]) {
      expect(init.method).toBe('GET');
      expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    }
  });

  it('fixes limit=50 and always sends the status, Active by default (AC-7, D14)', async () => {
    await get();

    expect(Object.fromEntries(projectsCall().searchParams)).toEqual({
      status: 'active',
      limit: '50',
    });
  });

  it('ignores a browser limit and any unknown key (AC-7)', async () => {
    await get('?limit=100&workspaceId=x&status=archived');

    expect(Object.fromEntries(projectsCall().searchParams)).toEqual({
      status: 'archived',
      limit: '50',
    });
  });

  it.each([
    ['archived', 'archived'],
    ['all', 'all'],
    ['an unknown status', 'nope'],
  ])('rebuilds the query from the parsed status for %s (AC-7)', async (_name, value) => {
    await get(`?status=${value}`);

    expect(projectsCall().searchParams.get('status')).toBe(value === 'nope' ? 'active' : value);
  });

  it('forwards the cursor (AC-7)', async () => {
    await get('?cursor=CUR-2');

    expect(projectsCall().searchParams.get('cursor')).toBe('CUR-2');
  });

  it.each([
    ['an empty cursor', '?cursor='],
    ['a repeated cursor', '?cursor=a&cursor=b'],
  ])('answers 400 invalid_cursor for %s and never calls NestJS (AC-7)', async (_name, query) => {
    const response = await get(query);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { cursor: ['invalid_cursor'] },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps a NestJS 400 on the cursor to 400 with the same field error (AC-4, AC-7)', async () => {
    projectsReply = reply(400, {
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

  it('answers 200 with only what a row reads, each count and nextCursor, no store (AC-7, NFR-001)', async () => {
    const response = await get();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({
      items: [
        { id: 'p-1', name: 'Project 1', priority: 'P1', status: 'active', goalCount: 4 },
        { id: 'p-2', name: 'Project 2', priority: 'P1', status: 'active', goalCount: 0 },
      ],
      nextCursor: 'CUR-2',
    });
    expect(state.jar.setCalls).toEqual([]);
  });

  it('counts 0 for a Project with no count entry and keeps the API order (AC-7)', async () => {
    countsReply = reply(200, { items: [] });

    const body = (await (await get()).json()) as { items: { id: string; goalCount: number }[] };

    expect(body.items.map(({ id, goalCount }) => [id, goalCount])).toEqual([
      ['p-1', 0],
      ['p-2', 0],
    ]);
  });

  it('answers the last page with a null nextCursor (AC-7)', async () => {
    projectsReply = reply(200, { items: [], nextCursor: null });

    expect(await (await get()).json()).toEqual({ items: [], nextCursor: null });
  });

  it.each(['session_expired', 'session_invalid'])(
    'passes a Projects page 401 %s with no endSession and no cookie change (AC-7, D-03-41)',
    async (code) => {
      projectsReply = reply(401, { code });

      const response = await get();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
    },
  );

  it.each(['session_expired', 'session_invalid'])(
    'passes a counts 401 %s as 401 with no endSession and no cookie change (AC-7, D-03-41)',
    async (code) => {
      countsReply = reply(401, { code });

      const response = await get();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
    },
  );

  it('answers 401 session_missing without a cookie, without NestJS, with no cookie change (AC-7)', async () => {
    state.jar = fakeCookies();

    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers 401 session_expired for a cookie with no row, without deleting anything (AC-7)', async () => {
    vi.mocked(findSessionByHash).mockResolvedValue(null);

    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it.each([
    ['a 500', () => (projectsReply = reply(500, { code: 'internal_error', detail: 'secret' }))],
    ['a 403', () => (projectsReply = reply(403, { code: 'forbidden' }))],
    [
      'a 400 that is not a cursor error',
      () =>
        (projectsReply = reply(400, {
          code: 'validation_failed',
          fieldErrors: { limit: ['max'] },
        })),
    ],
    ['a malformed 200', () => (projectsReply = reply(200, { items: 'x', nextCursor: null }))],
    ['an unreadable body', () => (projectsReply = () => new Response('<html>', { status: 502 }))],
    ['a network failure', () => (projectsReply = () => Promise.reject(new Error('network')))],
    [
      'a timeout',
      () => (projectsReply = () => Promise.reject(new DOMException('slow', 'TimeoutError'))),
    ],
  ])(
    'answers 500 unexpected for a Projects page %s, with no NestJS text (AC-7)',
    async (_n, arrange) => {
      arrange();

      const response = await get();

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ code: 'unexpected' });
    },
  );

  it.each([
    ['a 500', () => (countsReply = reply(500, { code: 'internal_error' }))],
    ['a 403', () => (countsReply = reply(403, { code: 'forbidden' }))],
    ['a malformed body', () => (countsReply = reply(200, { items: [{ projectId: 'p-1' }] }))],
    [
      'a negative count',
      () => (countsReply = reply(200, { items: [{ projectId: 'p-1', goalCount: -1 }] })),
    ],
    ['an unreadable body', () => (countsReply = () => new Response('<html>', { status: 502 }))],
    ['a network failure', () => (countsReply = () => Promise.reject(new Error('network')))],
  ])(
    'answers 500 unexpected, never rows without counts, when the counts read has %s (AC-4, AC-7)',
    async (_n, arrange) => {
      arrange();

      const response = await get();

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ code: 'unexpected' });
    },
  );

  it('answers a Projects page failure before a counts failure (AC-7)', async () => {
    projectsReply = reply(401, { code: 'session_expired' });
    countsReply = reply(500, { code: 'internal_error' });

    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
  });

  it('answers 500 unexpected when the handler throws (AC-7)', async () => {
    vi.mocked(findSessionByHash).mockRejectedValue(new Error('db down'));

    const response = await get();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });

  it('logs nothing and leaks no credential (AC-7)', async () => {
    const response = await get();

    expect(await response.text()).not.toMatch(/ACCESS|REFRESH|credential/);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });

  it('needs no Origin: a GET is not same-origin guarded (AC-7)', async () => {
    const response = await get();

    expect(response.status).toBe(200);
  });
});
