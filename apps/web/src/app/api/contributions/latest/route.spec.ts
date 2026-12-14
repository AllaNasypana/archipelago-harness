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
const nestItem = (n: number) => ({
  id: `c-${n}`,
  date: '2026-11-23',
  durationMinutes: 90,
  note: n === 2 ? null : 'Morning run',
  goal: { id: `g-${n}`, name: `Goal ${n}`, archived: false, completed: false },
  project: { id: 'p-1', name: 'Health Plan', archived: false },
  version: 2,
  weekFinalized: true,
});
const fetchMock = vi.fn<typeof fetch>();
type Reply = () => Response | Promise<Response>;
const reply =
  (status: number, body?: unknown): Reply =>
  () =>
    new Response(body === undefined ? null : JSON.stringify(body), { status });
let nest: Reply;
const get = (query = '') => GET(new NextRequest(`${APP_ORIGIN}/api/contributions/latest${query}`));
const PROJECT = '0f8fad5b-d9cb-469f-a165-70867728950e';
const GOAL = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const nestUrl = () => new URL((fetchMock.mock.calls[0] as [string])[0]);

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  state.jar = fakeCookies({ [SESSION]: ID });
  vi.mocked(findSessionByHash)
    .mockReset()
    .mockResolvedValue(row(new Date(NOW + 86_400_000)));
  vi.mocked(deleteSessionByHash).mockReset();
  nest = reply(200, { items: [nestItem(1), nestItem(2)], nextCursor: 'CUR-2' });
  fetchMock.mockReset().mockImplementation(async () => nest());
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('GET /api/contributions/latest forwarding (US-04-11-web AC-7)', () => {
  it('calls NestJS once at the contributions path with the stored token and limit=5 (AC-7)', async () => {
    await get(`?goalId=${GOAL}&to=2026-11-28`);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(nestUrl().pathname).toBe('/api/v1/contributions');
    expect(init.method).toBe('GET');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({
      limit: '5',
      goalId: GOAL,
      to: '2026-11-28',
    });
  });

  it('forwards only goalId and to; from, projectId, cursor, limit and unknown keys are ignored (AC-7)', async () => {
    await get(
      `?goalId=${GOAL}&to=2026-11-28&from=2026-11-01&projectId=${PROJECT}&cursor=C&limit=100&workspaceId=z`,
    );

    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({
      limit: '5',
      goalId: GOAL,
      to: '2026-11-28',
    });
  });

  it.each([
    ['a goalId that is no UUID', `?goalId=abc&to=2026-11-28`, { to: '2026-11-28' }],
    ['a date not on the calendar', `?goalId=${GOAL}&to=2026-02-30`, { goalId: GOAL }],
    ['a repeated to', `?goalId=${GOAL}&to=2026-11-01&to=2026-11-02`, { goalId: GOAL }],
  ])('drops %s and calls NestJS without it (AC-7)', async (_name, query, kept) => {
    const response = await get(query);

    expect(response.status).toBe(200);
    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({ limit: '5', ...kept });
  });

  it('lower-cases an upper-case goalId (AC-7, ADR-005)', async () => {
    await get(`?goalId=${GOAL.toUpperCase()}&to=2026-11-28`);

    expect(nestUrl().searchParams.get('goalId')).toBe(GOAL);
  });
});

describe('GET /api/contributions/latest answers (US-04-11-web AC-7)', () => {
  it('answers 200 { items } of four fields, no-store, no cursor, no cookie write (AC-7)', async () => {
    const response = await get(`?goalId=${GOAL}&to=2026-11-28`);

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({
      items: [
        { id: 'c-1', date: '2026-11-23', durationMinutes: 90, note: 'Morning run' },
        { id: 'c-2', date: '2026-11-23', durationMinutes: 90, note: null },
      ],
    });
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers an empty list (AC-7)', async () => {
    nest = reply(200, { items: [], nextCursor: null });

    expect(await (await get()).json()).toEqual({ items: [] });
  });

  it.each(['session_invalid', 'session_expired'])(
    'answers a NestJS 401 %s as 401 {code} with no cookie and no row change (AC-7)',
    async (code) => {
      nest = reply(401, { code });

      const response = await get(`?goalId=${GOAL}`);

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(state.jar.setCalls).toEqual([]);
      expect(deleteSessionByHash).not.toHaveBeenCalled();
    },
  );

  it('answers 401 session_missing without calling NestJS when there is no cookie (AC-7)', async () => {
    state.jar = fakeCookies();

    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['a 500', reply(500, { code: 'unexpected' })],
    ['a bad body', reply(200, { items: 'x', nextCursor: null })],
    [
      'a throw',
      () => {
        throw new Error('boom');
      },
    ],
  ])('answers 500 unexpected for %s (AC-7)', async (_name, failure) => {
    nest = failure as Reply;

    const response = await get();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(state.jar.setCalls).toEqual([]);
  });
});
