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
  note: null,
  goal: { id: `g-${n}`, name: `Goal ${n}`, extra: 'dropped' },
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
const get = (query = '') => GET(new NextRequest(`${APP_ORIGIN}/api/contributions${query}`));
const nestUrl = () => new URL((fetchMock.mock.calls[0] as [string])[0]);

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  state.jar = fakeCookies({ [SESSION]: ID });
  vi.mocked(findSessionByHash)
    .mockReset()
    .mockResolvedValue(row(new Date(NOW + 86_400_000)));
  vi.mocked(deleteSessionByHash).mockReset();
  nest = reply(200, { items: [nestItem(1)], nextCursor: 'CUR-2' });
  fetchMock.mockReset().mockImplementation(async () => nest());
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('GET /api/contributions forwarding (AC-7)', () => {
  it('calls NestJS once at the contributions path with the stored token and limit=25 (AC-7)', async () => {
    await get();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(nestUrl().pathname).toBe('/api/v1/contributions');
    expect(init.method).toBe('GET');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({ limit: '25' });
  });

  it('forwards the cursor (AC-7)', async () => {
    await get('?cursor=CUR-2');

    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({ limit: '25', cursor: 'CUR-2' });
  });

  it('forwards nothing else: from, to, goalId, projectId and a browser limit are ignored (AC-7, C1)', async () => {
    await get('?from=2026-11-01&to=2026-11-30&goalId=x&projectId=y&limit=100&workspaceId=z');

    expect(Object.fromEntries(nestUrl().searchParams)).toEqual({ limit: '25' });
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
});

describe('GET /api/contributions answers (AC-7)', () => {
  it('answers 200 with only the row fields and nextCursor, no-store, no cookie write (AC-7, R9)', async () => {
    const response = await get();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({
      items: [
        {
          id: 'c-1',
          date: '2026-11-23',
          durationMinutes: 90,
          note: null,
          goal: { id: 'g-1', name: 'Goal 1' },
          project: { name: 'Health Plan' },
          weekFinalized: true,
        },
      ],
      nextCursor: 'CUR-2',
    });
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers the last page with a null nextCursor (AC-7)', async () => {
    nest = reply(200, { items: [], nextCursor: null });

    expect(await (await get()).json()).toEqual({ items: [], nextCursor: null });
  });

  it('maps a NestJS 400 on the cursor to 400 with the same field error (AC-7)', async () => {
    nest = reply(400, { code: 'validation_failed', fieldErrors: { cursor: ['invalid_cursor'] } });

    const response = await get('?cursor=bad');

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      code: 'validation_failed',
      fieldErrors: { cursor: ['invalid_cursor'] },
    });
  });

  it.each(['session_invalid', 'session_expired'])(
    'answers a NestJS 401 %s as 401 {code} with no cookie and no row change (AC-4, AC-7)',
    async (code) => {
      nest = reply(401, { code });

      const response = await get();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(state.jar.setCalls).toEqual([]);
      expect(deleteSessionByHash).not.toHaveBeenCalled();
    },
  );

  it('answers 401 session_missing without a cookie, without NestJS or a cookie change (AC-4, AC-7)', async () => {
    state.jar = fakeCookies();

    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers 401 session_expired for a cookie with no row, deleting nothing (AC-4, AC-7)', async () => {
    vi.mocked(findSessionByHash).mockResolvedValue(null);

    const response = await get();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it.each([
    ['a 500', reply(500, { code: 'unexpected' })],
    ['a 403', reply(403, { code: 'forbidden' })],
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
  });

  it('needs no Origin and logs nothing, leaking no credential (AC-7)', async () => {
    const response = await get();

    expect(response.status).toBe(200);
    expect(JSON.stringify(await response.clone().json())).not.toMatch(/ACCESS|REFRESH/);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
