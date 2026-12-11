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
const week = { weekStart: '2026-12-07', weekEnd: '2026-12-13' };
const fetchMock = vi.fn<typeof fetch>();
const nest = (status: number, body?: unknown) =>
  fetchMock.mockImplementation(
    async () => new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
const request = (query: string) => new NextRequest(`http://localhost/api/weeks/of${query}`);

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  state.jar = fakeCookies({ [SESSION]: ID });
  vi.mocked(findSessionByHash)
    .mockReset()
    .mockResolvedValue(row(new Date(NOW + 86_400_000)));
  vi.mocked(deleteSessionByHash).mockReset();
  fetchMock.mockReset();
  nest(200, week);
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('GET /api/weeks/of (US-04-13-web AC-1)', () => {
  it('answers 200 with the two week fields and Cache-Control no-store (AC-1)', async () => {
    nest(200, { ...week, timezone: 'Europe/Kyiv' });

    const response = await GET(request('?date=2026-12-09'));

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual(week);
  });

  it('calls NestJS once at the weeks/of path with the date and the stored access token (AC-1)', async () => {
    await GET(request('?date=2026-12-09'));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new URL(url).pathname).toBe('/api/v1/weeks/of');
    expect(new URL(url).searchParams.get('date')).toBe('2026-12-09');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
  });

  it.each([
    ['a missing date', ''],
    ['an empty date', '?date='],
    ['a date of the wrong shape', '?date=2026-1-9'],
    ['a date with trailing text', '?date=2026-12-09x'],
  ])('answers 400 validation_failed for %s without calling NestJS (AC-1)', async (_name, query) => {
    const response = await GET(request(query));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: 'validation_failed' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it('leaks no token, logs nothing and sets no cookie (AC-1)', async () => {
    nest(200, { ...week, secret: 'ACCESS-credential' });

    const response = await GET(request('?date=2026-12-09'));

    expect(await response.text()).not.toMatch(/ACCESS|REFRESH|credential|secret/);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers 401 session_missing with no cookie, no NestJS call and no cookie change (AC-1)', async () => {
    state.jar = fakeCookies();

    const response = await GET(request('?date=2026-12-09'));

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it.each(['session_invalid', 'session_expired'])(
    'passes an api 401 %s through, keeping the session and setting no cookie (AC-1)',
    async (code) => {
      nest(401, { code });

      const response = await GET(request('?date=2026-12-09'));

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
    },
  );

  it.each([
    ['a 500', () => nest(500, { code: 'internal_error', detail: 'secret stack' })],
    ['a malformed 200', () => nest(200, { weekStart: '2026-1-5', weekEnd: '2026-12-13' })],
    ['a network failure', () => fetchMock.mockRejectedValue(new Error('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('answers 500 unexpected for %s, with no NestJS text (AC-1)', async (_name, arrange) => {
    arrange();

    const response = await GET(request('?date=2026-12-09'));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });
});
