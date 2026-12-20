// @vitest-environment node
import { createHash } from 'node:crypto';
import { NextRequest } from 'next/server';
import { deleteSessionByHash, findSessionByHash } from '@/lib/db/session-repository';
import { fakeCookies } from '@/test/fake-cookies';
import { GET } from './route';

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
const SESSION_ID = 'S'.repeat(43);
const GOAL = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const NOW = Date.now();
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const row = (expiresAt: Date) => ({
  idHash: sha256(SESSION_ID),
  userId: '0190f5b8-0000-7a3b-9d4f-0a1b2c3d4e5f',
  accessToken: 'ACCESS-credential',
  refreshToken: 'REFRESH-credential',
  accessTokenExpiresAt: new Date(NOW + 900_000),
  expiresAt,
  createdAt: new Date(NOW),
});
const WEEKS = [
  { weekStart: '2026-11-23', weekEnd: '2026-11-29' },
  { weekStart: '2026-11-30', weekEnd: '2026-12-06' },
];
const fetchMock = vi.fn<typeof fetch>();
type Reply = () => Response | Promise<Response>;
const reply =
  (status: number, body?: unknown): Reply =>
  () =>
    new Response(body === undefined ? null : JSON.stringify(body), { status });
let nest: Reply;
const get = (id = GOAL) =>
  GET(new NextRequest(`${APP_ORIGIN}/api/focus/impact/goal-completion/${id}`), {
    params: Promise.resolve({ goalId: id }),
  });
const nestUrl = () => new URL((fetchMock.mock.calls[0] as [string])[0]);

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  state.jar = fakeCookies({ [SESSION]: SESSION_ID });
  vi.mocked(findSessionByHash)
    .mockReset()
    .mockResolvedValue(row(new Date(NOW + 86_400_000)));
  vi.mocked(deleteSessionByHash).mockReset();
  nest = reply(200, { weeks: WEEKS, staysInCurrentWeek: true, extra: 1 });
  fetchMock.mockReset().mockImplementation(async () => nest());
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('GET /api/focus/impact/goal-completion/[goalId] forwarding (US-06-21-web AC-2)', () => {
  it('calls NestJS once at the Goal path with the stored token (AC-2)', async () => {
    await get();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(nestUrl().pathname).toBe(`/api/v1/focus/impact/goal-completion/${GOAL}`);
    expect(init.method).toBe('GET');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
  });
});

describe('GET /api/focus/impact/goal-completion/[goalId] answers (AC-2, AC-4)', () => {
  it('answers 200 with only the Weeks and staysInCurrentWeek, no-store, no cookie (AC-2)', async () => {
    const response = await get();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ weeks: WEEKS, staysInCurrentWeek: true });
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers 200 with an empty list of Weeks (AC-2)', async () => {
    nest = reply(200, { weeks: [], staysInCurrentWeek: false });

    const response = await get();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ weeks: [], staysInCurrentWeek: false });
  });

  it.each(['session_invalid', 'session_expired'])(
    'answers a NestJS 401 %s as 401 {code} with no cookie and no row deleted (AC-4)',
    async (code) => {
      nest = reply(401, { code });

      const response = await get();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(state.jar.setCalls).toEqual([]);
      expect(deleteSessionByHash).not.toHaveBeenCalled();
    },
  );

  it('answers 401 session_missing without a cookie, without calling NestJS (AC-4)', async () => {
    state.jar = fakeCookies();

    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers 401 session_expired for a cookie with no row, deleting nothing (AC-4)', async () => {
    vi.mocked(findSessionByHash).mockResolvedValue(null);

    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it.each([
    ['a 403 forbidden', 403, { code: 'forbidden' }, 403],
    ['a 404 goal_not_found', 404, { code: 'goal_not_found' }, 404],
    ['a 500', 500, { code: 'unexpected' }, 500],
    ['a 404 with another code', 404, { code: 'other' }, 500],
  ])(
    'answers NestJS %s through bffErrorResponse, with no cookie change (AC-4)',
    async (_name, status, body, expected) => {
      nest = reply(status, body);

      const response = await get();

      expect(response.status).toBe(expected);
      expect(await response.json()).toEqual(expected === 500 ? { code: 'unexpected' } : body);
      expect(state.jar.setCalls).toEqual([]);
      expect(deleteSessionByHash).not.toHaveBeenCalled();
    },
  );

  it('answers 500 unexpected for a malformed NestJS body (AC-4)', async () => {
    nest = reply(200, { weeks: 'x' });

    const response = await get();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });

  it('answers 500 unexpected when NestJS cannot be reached, and logs nothing (AC-4)', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));

    const response = await get();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
