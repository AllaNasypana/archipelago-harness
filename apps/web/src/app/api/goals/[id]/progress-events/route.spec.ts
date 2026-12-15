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
const nestEvent = {
  id: 'e-1',
  previousProgress: 65,
  newProgress: 72,
  note: null,
  occurredAt: '2026-11-27T16:42:00.000Z',
  timeZone: 'Europe/Kyiv',
  weekStart: '2026-11-23',
  finalized: true,
};
const fetchMock = vi.fn<typeof fetch>();
type Reply = () => Response | Promise<Response>;
const reply =
  (status: number, body?: unknown): Reply =>
  () =>
    new Response(body === undefined ? null : JSON.stringify(body), { status });
let nest: Reply;
const get = (query = '', id = GOAL) =>
  GET(new NextRequest(`${APP_ORIGIN}/api/goals/${id}/progress-events${query}`), {
    params: Promise.resolve({ id }),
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
  nest = reply(200, { items: [nestEvent], nextCursor: 'CUR-2', totalCount: 14 });
  fetchMock.mockReset().mockImplementation(async () => nest());
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('GET /api/goals/[id]/progress-events forwarding (US-05-04-web AC-2)', () => {
  it('calls NestJS once at the Goal path with the stored token and limit=10 (AC-2)', async () => {
    await get();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(nestUrl().pathname).toBe(`/api/v1/goals/${GOAL}/progress-events`);
    expect(init.method).toBe('GET');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({ limit: '10' });
  });

  it('forwards the cursor, and ignores a browser limit and any other key (AC-2)', async () => {
    await get('?cursor=CUR-2&limit=100&workspaceId=z&from=2026-01-01');

    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({ limit: '10', cursor: 'CUR-2' });
  });

  it.each([
    ['an empty cursor', '?cursor='],
    ['a repeated cursor', '?cursor=a&cursor=b'],
  ])('answers 400 invalid_cursor for %s and never calls NestJS (AC-2)', async (_name, query) => {
    const response = await get(query);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { cursor: ['invalid_cursor'] },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('GET /api/goals/[id]/progress-events answers (AC-2, AC-5)', () => {
  it('answers 200 with only the Event fields, nextCursor and totalCount, no-store, no cookie (AC-2)', async () => {
    const response = await get();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({
      items: [
        {
          id: 'e-1',
          previousProgress: 65,
          newProgress: 72,
          note: null,
          occurredAt: '2026-11-27T16:42:00.000Z',
          timeZone: 'Europe/Kyiv',
          finalized: true,
        },
      ],
      nextCursor: 'CUR-2',
      totalCount: 14,
    });
    expect(state.jar.setCalls).toEqual([]);
  });

  it('maps a NestJS 400 on the cursor to 400 with the same field error (AC-2)', async () => {
    nest = reply(400, { code: 'validation_failed', fieldErrors: { cursor: ['invalid_cursor'] } });

    const response = await get('?cursor=bad');

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { cursor: ['invalid_cursor'] },
    });
  });

  it.each(['session_invalid', 'session_expired'])(
    'answers a NestJS 401 %s as 401 {code} with no cookie and no row deleted (AC-5)',
    async (code) => {
      nest = reply(401, { code });

      const response = await get();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(state.jar.setCalls).toEqual([]);
      expect(deleteSessionByHash).not.toHaveBeenCalled();
    },
  );

  it('answers 401 session_missing without a cookie, without NestJS or a cookie change (AC-5)', async () => {
    state.jar = fakeCookies();

    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers 401 session_expired for a cookie with no row, deleting nothing (AC-5)', async () => {
    vi.mocked(findSessionByHash).mockResolvedValue(null);

    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it.each([
    ['a 403 forbidden', 403, { code: 'forbidden' }],
    ['a 404 goal_not_found', 404, { code: 'goal_not_found' }],
    ['a 500', 500, { code: 'unexpected' }],
  ])('answers %s as 500 unexpected, with no cookie change (AC-2)', async (_name, status, body) => {
    nest = reply(status, body);

    const response = await get();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers 500 unexpected for a malformed NestJS page (AC-2)', async () => {
    nest = reply(200, { items: [{}], nextCursor: null, totalCount: 1 });

    const response = await get();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });

  it('answers 500 unexpected when NestJS cannot be reached, and logs nothing (AC-2)', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));

    const response = await get();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
