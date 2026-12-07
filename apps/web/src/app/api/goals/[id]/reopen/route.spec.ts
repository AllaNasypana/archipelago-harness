// @vitest-environment node
import { createHash } from 'node:crypto';
import { deleteSessionByHash, findSessionByHash } from '@/lib/db/session-repository';
import { fakeCookies } from '@/test/fake-cookies';
import { POST } from './route';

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
  name: 'Run a marathon',
  description: 'Notes',
  priority: 'P1',
  status: 'active',
  archived: false,
  progress: 100,
  deadline: null,
  version: 5,
  project: { id: 'p-1', name: 'Health Plan', archived: false },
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
const post = ({ origin = APP_ORIGIN, body, id = ID }: Options = {}) => {
  const request = new Request(`${APP_ORIGIN}/api/goals/${id}/reopen`, {
    method: 'POST',
    headers: { ...(origin !== null && { Origin: origin }) },
    body,
  });
  return { request, response: POST(request, { params: Promise.resolve({ id }) }) };
};
const nestCall = () => fetchMock.mock.calls[0] as [string, RequestInit];

describe('POST /api/goals/[id]/reopen origin (AC-9)', () => {
  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
    ['Origin null', 'null'],
  ])('answers 403 origin_not_allowed for %s and does nothing else', async (_name, origin) => {
    const response = await post({ origin }).response;

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
    expect(findSessionByHash).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });
});

describe('POST /api/goals/[id]/reopen forwarding (AC-9)', () => {
  it('calls NestJS once at the awaited id path with the stored access token and no body', async () => {
    await post().response;

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = nestCall();
    expect(url).toBe(`http://localhost:3001/api/v1/goals/${ID}/reopen`);
    expect(init.method).toBe('POST');
    expect(init.body ?? null).toBeNull();
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(JSON.stringify([...new Headers(init.headers).entries()])).not.toContain('REFRESH');
  });

  it('never reads or forwards the browser body', async () => {
    const { request, response } = post({ body: JSON.stringify({ status: 'x', version: 9 }) });
    await response;

    expect(request.bodyUsed).toBe(false);
    expect(nestCall()[1].body ?? null).toBeNull();
  });

  it('answers 500 unexpected without a route context and does not call NestJS', async () => {
    const request = new Request(`${APP_ORIGIN}/api/goals/${ID}/reopen`, {
      method: 'POST',
      headers: { Origin: APP_ORIGIN },
    });

    const response = await POST(request);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers 500 unexpected when the params promise rejects', async () => {
    const request = new Request(`${APP_ORIGIN}/api/goals/${ID}/reopen`, {
      method: 'POST',
      headers: { Origin: APP_ORIGIN },
    });

    const params = Promise.reject<{ id: string }>(new Error('boom'));
    params.catch(() => {});

    const response = await POST(request, { params });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });
});

describe('POST /api/goals/[id]/reopen answers (AC-9)', () => {
  it('answers 200 with only the id, no other NestJS field and no cookie write', async () => {
    const response = await post().response;

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: ID });
    expect(state.jar.setCalls).toEqual([]);
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });

  it.each([
    ['a 500', () => nest(500, { code: 'internal', detail: 'secret stack' })],
    ['a 400', () => nest(400, { code: 'validation_failed', fieldErrors: { id: ['uuid'] } })],
    ['a 403', () => nest(403, { code: 'forbidden' })],
    ['a 404', () => nest(404, { code: 'goal_not_found' })],
    ['a malformed 200', () => nest(200, { name: 'no id' })],
    [
      'an unreadable body',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network failure', () => fetchMock.mockRejectedValue(new Error('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('answers 500 unexpected for %s, with no NestJS text and one call', async (_name, arrange) => {
    arrange();

    const response = await post().response;

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });
});

describe('POST /api/goals/[id]/reopen expected 409 (AC-7, AC-9)', () => {
  it.each(['project_archived', 'goal_archived'])(
    'passes a NestJS 409 %s to the browser with its own code, without touching the session',
    async (code) => {
      nest(409, { code });

      const response = await post().response;

      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it.each(['stale_write', 'goal_progress_below_100'])(
    'answers 500 unexpected for a 409 %s',
    async (code) => {
      nest(409, { code });

      const response = await post().response;

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ code: 'unexpected' });
    },
  );
});

describe('POST /api/goals/[id]/reopen session ended (AC-9)', () => {
  it('answers 401 session_missing without a cookie, without calling NestJS, and clears the cookie', async () => {
    state.jar = fakeCookies();

    const response = await post().response;

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([sessionClear]);
  });

  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS 401 %s after deleting the row and clearing the cookie',
    async (code) => {
      nest(401, { code });

      const response = await post().response;

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(SESSION_ID));
      expect(state.jar.setCalls).toEqual([sessionClear]);
    },
  );
});

describe('POST /api/goals/[id]/reopen privacy (AC-9)', () => {
  it.each([
    ['200', () => nest(200, nestGoal)],
    ['404', () => nest(404, { code: 'goal_not_found' })],
    ['409', () => nest(409, { code: 'goal_archived' })],
    ['500', () => nest(500, { code: 'x' })],
    ['401', () => nest(401, { code: 'session_invalid' })],
  ])('logs nothing and leaks no credential for %s', async (_name, arrange) => {
    arrange();

    const response = await post().response;

    expect(await response.text()).not.toMatch(/ACCESS|REFRESH|credential/);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
