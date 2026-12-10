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
const nestTotal = { from: '2026-11-23', to: '2026-11-29', totalMinutes: 150, count: 3 };
const fetchMock = vi.fn<typeof fetch>();
type Reply = () => Response | Promise<Response>;
const reply =
  (status: number, body?: unknown): Reply =>
  () =>
    new Response(body === undefined ? null : JSON.stringify(body), { status });
let nest: Reply;
const get = (query = '') => GET(new NextRequest(`${APP_ORIGIN}/api/contributions/total${query}`));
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
  nest = reply(200, nestTotal);
  fetchMock.mockReset().mockImplementation(async () => nest());
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('GET /api/contributions/total forwarding (US-04-06-web AC-2, AC-3)', () => {
  it('calls NestJS once at the total path with the stored token and no query (AC-2)', async () => {
    await get();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(nestUrl().pathname).toBe('/api/v1/contributions/total');
    expect(init.method).toBe('GET');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect([...nestUrl().searchParams]).toEqual([]);
  });

  it('forwards the four filters; limit, cursor and unknown keys are never forwarded (AC-6)', async () => {
    await get(
      `?from=2026-11-01&to=2026-11-30&projectId=${PROJECT}&goalId=${GOAL}&limit=100&cursor=C&workspaceId=z`,
    );

    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({
      from: '2026-11-01',
      to: '2026-11-30',
      projectId: PROJECT,
      goalId: GOAL,
    });
  });

  it('forwards a UUID excludeId lower-cased next to the four filters, still dropping limit, cursor and unknown keys (AC-6, ADR-005)', async () => {
    await get(
      `?from=2026-11-01&to=2026-11-30&projectId=${PROJECT}&goalId=${GOAL}&limit=100&cursor=C&excludeId=${GOAL.toUpperCase()}&workspaceId=z`,
    );

    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({
      from: '2026-11-01',
      to: '2026-11-30',
      projectId: PROJECT,
      goalId: GOAL,
      excludeId: GOAL,
    });
  });

  it('forwards excludeId alone for a day read (AC-6)', async () => {
    await get(`?from=2026-11-10&to=2026-11-10&excludeId=${PROJECT}`);

    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({
      from: '2026-11-10',
      to: '2026-11-10',
      excludeId: PROJECT,
    });
  });

  it.each(['abc', '123', ''])(
    'drops a malformed excludeId %j and the read goes on without it (AC-6)',
    async (value) => {
      const response = await get(`?from=2026-11-10&to=2026-11-10&excludeId=${value}`);

      expect(response.status).toBe(200);
      expect(Object.fromEntries(nestUrl().searchParams)).toEqual({
        from: '2026-11-10',
        to: '2026-11-10',
      });
    },
  );

  it('still answers 400 date_range_order for a reversed range with an excludeId, never calling NestJS (AC-6)', async () => {
    const response = await get(`?from=2026-11-30&to=2026-11-01&excludeId=${PROJECT}`);

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('forwards one lone date and lower-cases an upper-case ID (AC-2, ADR-005)', async () => {
    await get(`?to=2026-11-30&goalId=${GOAL.toUpperCase()}`);

    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({ to: '2026-11-30', goalId: GOAL });
  });

  it.each([
    ['a date that is not on the calendar', '?from=2026-02-30', {}],
    ['a one-digit date', '?to=2026-1-1', {}],
    ['an ID that is no UUID', '?projectId=abc&goalId=123', {}],
    ['a repeated from', '?from=2026-11-01&from=2026-11-02', {}],
    [
      'a malformed value next to a valid one',
      `?from=nope&projectId=${PROJECT}`,
      { projectId: PROJECT },
    ],
  ])('drops %s and calls NestJS without it (AC-2)', async (_name, query, kept) => {
    const response = await get(query);

    expect(response.status).toBe(200);
    expect(Object.fromEntries(nestUrl().searchParams)).toEqual(kept);
  });

  it('answers 400 validation_failed with date_range_order under from and to for a reversed pair, never calling NestJS (AC-3)', async () => {
    const response = await get('?from=2026-11-30&to=2026-11-01');

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { from: ['date_range_order'], to: ['date_range_order'] },
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it.each([
    ['equal days', '?from=2026-11-10&to=2026-11-10'],
    ['an ordered pair', '?from=2026-11-01&to=2026-11-10'],
  ])('does not refuse %s (AC-3)', async (_name, query) => {
    expect((await get(query)).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not refuse a pair when one side is malformed: it is dropped first (AC-2, AC-3)', async () => {
    const response = await get('?from=2026-11-30&to=2026-02-30');

    expect(response.status).toBe(200);
    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({ from: '2026-11-30' });
  });
});

describe('GET /api/contributions/total answers (US-04-06-web AC-1, AC-5)', () => {
  it('answers 200 with only totalMinutes and count, no-store, no cookie write (AC-1)', async () => {
    const response = await get();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ totalMinutes: 150, count: 3 });
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers a zero total (AC-1)', async () => {
    nest = reply(200, { from: null, to: null, totalMinutes: 0, count: 0 });

    expect(await (await get()).json()).toEqual({ totalMinutes: 0, count: 0 });
  });

  it.each(['session_invalid', 'session_expired'])(
    'answers a NestJS 401 %s as 401 {code} with no cookie and no row change (AC-5)',
    async (code) => {
      nest = reply(401, { code });

      const response = await get();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(state.jar.setCalls).toEqual([]);
      expect(deleteSessionByHash).not.toHaveBeenCalled();
    },
  );

  it('answers 401 session_missing without a cookie, without calling NestJS (AC-5)', async () => {
    state.jar = fakeCookies();

    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it.each([
    ['a 500', reply(500, { code: 'unexpected' })],
    ['a 403', reply(403, { code: 'forbidden' })],
    ['a bad body', reply(200, { totalMinutes: 'x', count: 1 })],
    [
      'a throw',
      () => {
        throw new Error('boom');
      },
    ],
  ])('answers 500 unexpected for %s (AC-5)', async (_name, failure) => {
    nest = failure as Reply;

    const response = await get();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });

  it('needs no Origin and logs nothing, leaking no credential (AC-5)', async () => {
    const response = await get();

    expect(response.status).toBe(200);
    expect(JSON.stringify(await response.clone().json())).not.toMatch(/ACCESS|REFRESH/);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
