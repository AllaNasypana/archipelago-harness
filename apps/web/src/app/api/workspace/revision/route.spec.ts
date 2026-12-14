// @vitest-environment node
import { createHash } from 'node:crypto';
import { getWorkspaceRevision } from '@/lib/api/get-workspace-revision';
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
// A pass-through, so one case can make the adapter throw.
vi.mock('@/lib/api/get-workspace-revision', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api/get-workspace-revision')>();
  return { getWorkspaceRevision: vi.fn(actual.getWorkspaceRevision) };
});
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
const fetchMock = vi.fn<typeof fetch>();
const nest = (status: number, body?: unknown) =>
  fetchMock.mockImplementation(
    async () => new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  state.jar = fakeCookies({ [SESSION]: ID });
  vi.mocked(findSessionByHash)
    .mockReset()
    .mockResolvedValue(row(new Date(NOW + 86_400_000)));
  vi.mocked(deleteSessionByHash).mockReset();
  fetchMock.mockReset();
  nest(200, { revision: '42' });
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('GET /api/workspace/revision', () => {
  it('answers 200 with the revision only and Cache-Control no-store (AC-6)', async () => {
    nest(200, { revision: '42', workspaceId: 'W', extra: 1 });

    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ revision: '42' });
  });

  it('calls NestJS once, at the revision path, with the stored access token (AC-6)', async () => {
    await GET();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new URL(url).pathname).toBe('/api/v1/workspace/revision');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
  });

  it('leaks no token and no NestJS field, logs nothing and sets no cookie (AC-6)', async () => {
    nest(200, { revision: '42', secret: 'ACCESS-credential' });

    const response = await GET();

    expect(await response.text()).not.toMatch(/ACCESS|REFRESH|credential|secret/);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers 401 session_missing without a cookie, without NestJS, with no cookie change (AC-6)', async () => {
    state.jar = fakeCookies();

    const response = await GET();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers 401 session_expired for a cookie with no row, deleting nothing (AC-6)', async () => {
    vi.mocked(findSessionByHash).mockResolvedValue(null);

    const response = await GET();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([]);
  });

  it.each(['session_invalid', 'session_expired'])(
    'passes an api 401 %s through, keeping the session and setting no cookie (AC-6)',
    async (code) => {
      nest(401, { code });

      const response = await GET();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
    },
  );

  it.each([
    ['a 500', () => nest(500, { code: 'internal_error', detail: 'secret stack' })],
    ['a 403', () => nest(403, { code: 'forbidden' })],
    ['a 200 with a revision that is not digits', () => nest(200, { revision: '1a' })],
    ['a 200 with a number revision', () => nest(200, { revision: 42 })],
    ['a 200 with no revision', () => nest(200, {})],
    [
      'an unreadable body',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network failure', () => fetchMock.mockRejectedValue(new Error('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('slow', 'TimeoutError'))],
  ])('answers 500 unexpected for %s, with no NestJS text (AC-6)', async (_name, arrange) => {
    arrange();

    const response = await GET();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });

  it('answers 500 unexpected when the adapter throws (AC-6)', async () => {
    vi.mocked(getWorkspaceRevision).mockRejectedValueOnce(new Error('boom'));

    const response = await GET();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(state.jar.setCalls).toEqual([]);
  });
});
