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
const BANNER = 'unverified_banner_dismissed';
const ID = 'S'.repeat(43);
const NOW = Date.now();
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const sessionClear = [
  SESSION,
  '',
  { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 },
];
const bannerClear = [
  BANNER,
  '',
  { httpOnly: true, secure: false, sameSite: 'lax', path: '/', maxAge: 0 },
];
const bannerSet = [BANNER, '1', { httpOnly: true, secure: false, sameSite: 'lax', path: '/' }];
const row = (expiresAt: Date) => ({
  idHash: sha256(ID),
  userId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
  accessToken: 'ACCESS-credential',
  refreshToken: 'REFRESH-credential',
  accessTokenExpiresAt: null,
  expiresAt,
  createdAt: new Date(NOW),
});

beforeEach(() => {
  vi.stubEnv('APP_ORIGIN', APP_ORIGIN);
  state.jar = fakeCookies();
  vi.mocked(findSessionByHash).mockReset();
  vi.mocked(deleteSessionByHash).mockReset();
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const post = (origin: string | null = APP_ORIGIN, body?: string) =>
  POST(
    new Request(`${APP_ORIGIN}/api/auth/dismiss-unverified-banner`, {
      method: 'POST',
      headers: { ...(origin !== null && { Origin: origin }) },
      body,
    }),
  );

describe('dismiss-unverified-banner origin (AC-6)', () => {
  it.each([
    ['a foreign origin', 'http://evil.com'],
    ['a missing origin', null],
    ['Origin null', 'null'],
  ])('answers 403 origin_not_allowed for %s and sets nothing (AC-6)', async (_name, origin) => {
    state.jar = fakeCookies({ [SESSION]: ID, [BANNER]: '1' });
    vi.mocked(findSessionByHash).mockResolvedValue(row(new Date(NOW + 86_400_000)));

    const response = await post(origin);

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
    expect(state.jar.setCalls).toEqual([]);
    expect(findSessionByHash).not.toHaveBeenCalled();
    expect(deleteSessionByHash).not.toHaveBeenCalled();
  });
});

describe('dismiss-unverified-banner without a live session (AC-6)', () => {
  it('answers 401 session_missing without a session cookie, setting no dismissal (AC-6)', async () => {
    const response = await post();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(state.jar.setCalls).toEqual([sessionClear]);
    expect(findSessionByHash).not.toHaveBeenCalled();
  });

  it('also expires a present dismissal cookie on session_missing (AC-6)', async () => {
    state.jar = fakeCookies({ [BANNER]: '1' });

    const response = await post();

    expect(response.status).toBe(401);
    expect(state.jar.setCalls).toEqual([bannerClear, sessionClear]);
  });

  it('answers 401 session_expired for a well-formed cookie with no row and ends the session (AC-6)', async () => {
    state.jar = fakeCookies({ [SESSION]: ID, [BANNER]: '1' });
    vi.mocked(findSessionByHash).mockResolvedValue(null);

    const response = await post();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
    expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(ID));
    expect(state.jar.setCalls).toEqual([bannerClear, sessionClear]);
  });

  it('answers 401 session_expired for a lapsed row, never setting the dismissal (AC-6)', async () => {
    state.jar = fakeCookies({ [SESSION]: ID });
    vi.mocked(findSessionByHash).mockResolvedValue(row(new Date(NOW - 1000)));

    const response = await post();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
    expect(deleteSessionByHash).toHaveBeenCalledExactlyOnceWith(sha256(ID));
    expect(state.jar.setCalls).toEqual([sessionClear]);
  });

  it('answers 401 session_expired for a malformed cookie without a database call (AC-6)', async () => {
    state.jar = fakeCookies({ [SESSION]: 'bad' });

    const response = await post();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
    expect(findSessionByHash).not.toHaveBeenCalled();
    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls).toEqual([sessionClear]);
  });
});

describe('dismiss-unverified-banner with a live session (AC-6)', () => {
  beforeEach(() => {
    state.jar = fakeCookies({ [SESSION]: ID });
    vi.mocked(findSessionByHash).mockResolvedValue(row(new Date(NOW + 86_400_000)));
  });

  it('answers 204 with an empty body and one browser-session cookie write (AC-6)', async () => {
    const response = await post();

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
    expect(state.jar.setCalls).toEqual([bannerSet]);
    const options = state.jar.setCalls[0]?.[2] ?? {};
    expect(options).not.toHaveProperty('maxAge');
    expect(options).not.toHaveProperty('expires');
  });

  it('changes neither the row nor the session cookie (AC-6)', async () => {
    await post();

    expect(deleteSessionByHash).not.toHaveBeenCalled();
    expect(state.jar.setCalls.map(([name]) => name)).toEqual([BANNER]);
  });

  it('ignores a request body (AC-6)', async () => {
    const response = await post(APP_ORIGIN, JSON.stringify({ dismissed: false, userId: 'x' }));

    expect(response.status).toBe(204);
    expect(state.jar.setCalls).toEqual([bannerSet]);
  });
});

describe('dismiss-unverified-banner storage failures (AC-7)', () => {
  it('answers 500 unexpected and sets no dismissal when the row lookup rejects (AC-7)', async () => {
    state.jar = fakeCookies({ [SESSION]: ID });
    vi.mocked(findSessionByHash).mockRejectedValue(new Error('db down'));

    const response = await post();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(state.jar.setCalls).toEqual([]);
  });

  it('answers 500 unexpected when ending the session rejects (AC-7)', async () => {
    state.jar = fakeCookies({ [SESSION]: ID });
    vi.mocked(findSessionByHash).mockResolvedValue(null);
    vi.mocked(deleteSessionByHash).mockRejectedValue(new Error('db down'));

    const response = await post();

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ code: 'unexpected' });
    expect(state.jar.setCalls.map(([, value]) => value)).not.toContain('1');
  });
});

describe('dismiss-unverified-banner privacy (AC-6)', () => {
  it.each([
    [
      '204',
      async () => {
        state.jar = fakeCookies({ [SESSION]: ID });
        vi.mocked(findSessionByHash).mockResolvedValue(row(new Date(NOW + 86_400_000)));
      },
    ],
    ['401 session_missing', async () => {}],
    [
      '500',
      async () => {
        state.jar = fakeCookies({ [SESSION]: ID });
        vi.mocked(findSessionByHash).mockRejectedValue(new Error('db down'));
      },
    ],
  ])('logs nothing and leaks no credential for %s (AC-6)', async (_name, arrange) => {
    await arrange();

    const response = await post();

    expect(await response.text()).not.toMatch(/ACCESS|REFRESH|credential/);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
