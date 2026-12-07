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
  nest(204);
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type PostOptions = { origin?: string | null; body?: string; headers?: Record<string, string> };
const post = ({ origin = APP_ORIGIN, body, headers = {} }: PostOptions = {}) =>
  POST(
    new Request(`${APP_ORIGIN}/api/account/verification-email`, {
      method: 'POST',
      headers: { ...(origin !== null && { Origin: origin }), ...headers },
      body,
    }),
  );
const json = (value: unknown) => JSON.stringify(value);
const nestCall = () => fetchMock.mock.calls[0] as [string, RequestInit];

describe('POST /api/account/verification-email origin (AC-6)', () => {
  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
    ['Origin null', 'null'],
  ])(
    'answers 403 origin_not_allowed for %s and does nothing else (AC-6)',
    async (_name, origin) => {
      const response = await post({ origin, body: json({ locale: 'en' }) });

      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
      expect(findSessionByHash).not.toHaveBeenCalled();
      expect(deleteSessionByHash).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
      expect(state.jar.setCalls).toEqual([]);
    },
  );
});

describe('POST /api/account/verification-email forwarding (AC-6)', () => {
  it('calls NestJS once at the account path with the stored access token (AC-6)', async () => {
    await post({ body: json({ locale: 'en' }) });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = nestCall();
    expect(url).toBe('http://localhost:3001/api/v1/account/verification-email');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-credential');
    expect(JSON.stringify([...new Headers(init.headers).entries()])).not.toContain('REFRESH');
  });

  it('rebuilds the body as { locale } and drops every other browser field (AC-6)', async () => {
    await post({ body: json({ locale: 'uk', token: 't', email: 'e', userId: 'u' }) });

    expect(nestCall()[1].body).toBe('{"locale":"uk"}');
  });

  it.each([
    ['an unsupported locale', json({ locale: 'fr' })],
    ['invalid JSON', '{not json'],
    ['an empty body', ''],
    ['no body', undefined],
    ['an array', json([{ locale: 'uk' }])],
  ])('sends { locale: "en" } for %s (AC-6)', async (_name, body) => {
    await post({ body });

    expect(nestCall()[1].body).toBe('{"locale":"en"}');
  });

  it('sends the rightmost X-Forwarded-For entry as X-Client-Ip (AC-6)', async () => {
    await post({
      body: json({ locale: 'en' }),
      headers: { 'X-Forwarded-For': '10.0.0.1, 203.0.113.9' },
    });

    expect(new Headers(nestCall()[1].headers).get('x-client-ip')).toBe('203.0.113.9');
  });

  it('never forwards a browser-sent X-Client-Ip (AC-6)', async () => {
    await post({ body: json({ locale: 'en' }), headers: { 'X-Client-Ip': '1.2.3.4' } });

    expect(new Headers(nestCall()[1].headers).has('x-client-ip')).toBe(false);
  });
});

describe('POST /api/account/verification-email answers (AC-6)', () => {
  it('maps a NestJS 204 to 204 with an empty body and no cookie write (AC-6)', async () => {
    const response = await post({ body: json({ locale: 'en' }) });

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
    expect(state.jar.setCalls).toEqual([]);
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });

  it('maps 409 email_already_verified (AC-2, AC-6)', async () => {
    nest(409, { code: 'email_already_verified' });

    const response = await post({ body: json({ locale: 'en' }) });

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code: 'email_already_verified' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });

  it('maps 429 rate_limited and copies Retry-After verbatim (AC-3, AC-6)', async () => {
    nest(429, { code: 'rate_limited' }, { 'Retry-After': '17' });

    const response = await post({ body: json({ locale: 'en' }) });

    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('17');
    expect(await response.json()).toEqual({ code: 'rate_limited' });
  });

  it.each([
    ['a 500', () => nest(500, { code: 'internal' })],
    ['a 400', () => nest(400, { code: 'validation_failed', fieldErrors: {} })],
    ['a 404', () => nest(404, { code: 'not_found' })],
    [
      'an unreadable body',
      () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 })),
    ],
    ['a network failure', () => fetchMock.mockRejectedValue(new Error('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'))],
  ])('answers 500 unexpected for %s (AC-6)', async (_name, arrange) => {
    arrange();

    const response = await post({ body: json({ locale: 'en' }) });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });
});

describe('POST /api/account/verification-email session ended (AC-6)', () => {
  it('answers 401 session_missing without a cookie, without calling NestJS, and clears the cookie (AC-6)', async () => {
    state.jar = fakeCookies();

    const response = await post({ body: json({ locale: 'en' }) });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([sessionClear]);
  });

  it('answers 401 session_expired for a cookie with no row, ends the session, no NestJS call (AC-6)', async () => {
    vi.mocked(findSessionByHash).mockResolvedValue(null);

    const response = await post({ body: json({ locale: 'en' }) });

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(ID));
    expect(state.jar.setCalls).toEqual([sessionClear]);
  });

  it.each(['session_expired', 'session_invalid'])(
    'passes a NestJS 401 %s after deleting the row and clearing the cookie (AC-6)',
    async (code) => {
      nest(401, { code });

      const response = await post({ body: json({ locale: 'en' }) });

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(ID));
      expect(state.jar.setCalls).toEqual([sessionClear]);
    },
  );

  it('answers 500 unexpected when ending the session rejects (AC-6)', async () => {
    nest(401, { code: 'session_expired' });
    vi.mocked(deleteSessionByHash).mockRejectedValue(new Error('db down'));

    const response = await post({ body: json({ locale: 'en' }) });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
  });
});

describe('POST /api/account/verification-email privacy (AC-6)', () => {
  it.each([
    ['204', () => nest(204)],
    ['409', () => nest(409, { code: 'email_already_verified' })],
    ['500', () => nest(500, { code: 'x' })],
    ['401', () => nest(401, { code: 'session_invalid' })],
  ])('logs nothing and leaks no credential for %s (AC-6)', async (_name, arrange) => {
    arrange();

    const response = await post({ body: json({ locale: 'en' }) });

    expect(await response.text()).not.toMatch(/ACCESS|REFRESH|credential/);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
