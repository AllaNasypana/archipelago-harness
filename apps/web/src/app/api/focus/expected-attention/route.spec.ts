// @vitest-environment node
import { createHash } from 'node:crypto';
import { weeklyPlanVectors } from '@archipelago/shared/validation-vectors';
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
const ID = 'S'.repeat(43);
const NOW = Date.now();
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const row = (expiresAt: Date) => ({
  idHash: sha256(ID),
  userId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
  accessToken: 'ACCESS-credential',
  refreshToken: 'REFRESH-credential',
  accessTokenExpiresAt: new Date(NOW + 900_000),
  expiresAt,
  createdAt: new Date(NOW),
});
const A = '0f8fad5b-d9cb-469f-a165-70867728950e';
const B = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const nestBody = {
  items: [
    { goalId: B, expectedAttention: 60 },
    { goalId: A, expectedAttention: 40 },
  ],
};
const fetchMock = vi.fn<typeof fetch>();
type Reply = () => Response | Promise<Response>;
const reply =
  (status: number, body?: unknown): Reply =>
  () =>
    new Response(body === undefined ? null : JSON.stringify(body), { status });
let nest: Reply;
const get = (query = '') =>
  GET(new NextRequest(`${APP_ORIGIN}/api/focus/expected-attention${query}`));
const goals = (...ids: string[]) => ids.map((id) => `goalId=${id}`).join('&');
const MOST = Math.max(...weeklyPlanVectors.goals.accept.map(({ value }) => value.length));
const OVER = Math.max(...weeklyPlanVectors.goals.reject.map(({ value }) => value.length));
const idsOf = (count: number) => Array.from({ length: count }, (_, index) => `g${index}`);
const nestUrl = () => new URL((fetchMock.mock.calls[0] as [string])[0]);

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  state.jar = fakeCookies({ [SESSION]: ID });
  vi.mocked(findSessionByHash)
    .mockReset()
    .mockResolvedValue(row(new Date(NOW + 86_400_000)));
  vi.mocked(deleteSessionByHash).mockReset();
  nest = reply(200, nestBody);
  fetchMock.mockReset().mockImplementation(async () => nest());
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('GET /api/focus/expected-attention forwarding (US-06-05-web AC-7)', () => {
  it('calls NestJS once at the path with the stored token and the goalIds in order (AC-7)', async () => {
    await get(`?${goals(B, A)}`);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(nestUrl().pathname).toBe('/api/v1/focus/expected-attention');
    expect(init.method).toBe('GET');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(nestUrl().searchParams.getAll('goalId')).toEqual([B, A]);
  });

  it('forwards the most goalIds in order, once, and ignores every other key (AC-3)', async () => {
    const ids = idsOf(MOST);

    await get(`?${goals(...ids)}&limit=2&week=2026-11-23&workspaceId=z`);

    expect(MOST).toBe(100);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(nestUrl().searchParams.getAll('goalId')).toEqual(ids);
    expect([...nestUrl().searchParams.keys()]).toEqual(Array(MOST).fill('goalId'));
  });

  it.each([
    ['no goalId', ''],
    ['only other keys', '?week=2026-11-23'],
    ['one over the most goalIds', `?${goals(...idsOf(OVER))}`],
  ])('answers 400 validation_failed for %s, never calling NestJS (AC-3)', async (_name, query) => {
    const response = await get(query);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'validation_failed' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });
});

describe('GET /api/focus/expected-attention answers (US-06-05-web AC-7)', () => {
  it('answers 200 with only the items, no-store and no cookie write (AC-7)', async () => {
    const response = await get(`?${goals(B, A)}`);

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual(nestBody);
    expect(state.jar.setCalls).toEqual([]);
  });

  it('needs no Origin: a read is not a state change (AC-7)', async () => {
    expect((await get(`?${goals(A)}`)).status).toBe(200);
  });

  it.each([
    [401, 'session_invalid'],
    [401, 'session_expired'],
    [403, 'forbidden'],
    [404, 'goal_not_found'],
  ])(
    'answers a NestJS %s %s as that status and code, ending no session (AC-7)',
    async (status, code) => {
      nest = reply(status, { code });

      const response = await get(`?${goals(A)}`);

      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({ code });
      expect(state.jar.setCalls).toEqual([]);
      expect(deleteSessionByHash).not.toHaveBeenCalled();
    },
  );

  it('answers a NestJS 400 on goalId with its field errors (AC-7)', async () => {
    nest = reply(400, { code: 'validation_failed', fieldErrors: { goalId: ['array_unique'] } });

    const response = await get(`?${goals(A, A)}`);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { goalId: ['array_unique'] },
    });
  });

  it('answers 401 session_missing without a cookie, without calling NestJS (AC-7)', async () => {
    state.jar = fakeCookies();

    const response = await get(`?${goals(A)}`);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it.each([
    ['a 500', reply(500, { code: 'unexpected' })],
    ['a bad body', reply(200, { items: [{ goalId: A, expectedAttention: 'x' }] })],
    [
      'a throw',
      () => {
        throw new Error('boom');
      },
    ],
  ])('answers 500 unexpected for %s (AC-7)', async (_name, failure) => {
    nest = failure as Reply;

    const response = await get(`?${goals(A)}`);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });

  it('logs nothing and leaks no credential (AC-7)', async () => {
    const response = await get(`?${goals(A)}`);

    expect(JSON.stringify(await response.clone().json())).not.toMatch(/ACCESS|REFRESH/);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
