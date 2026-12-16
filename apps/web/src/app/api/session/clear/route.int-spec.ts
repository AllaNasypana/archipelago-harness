// @vitest-environment node
import { createHash } from 'node:crypto';
import { NextRequest } from 'next/server';
import { createSession } from '@/lib/auth/session';
import { getPrisma } from '@/lib/db/prisma';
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

const COOKIE = '__Host-session';
const origin = process.env.APP_ORIGIN as string;
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const clearing = [
  COOKIE,
  '',
  { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 },
];

const count = async () =>
  Number(
    (
      await getPrisma().$queryRawUnsafe<{ n: bigint }[]>(
        'SELECT count(*) AS n FROM "bff"."session"',
      )
    )[0]?.n,
  );
const call = (query: string) => GET(new NextRequest(`${origin}/api/session/clear${query}`));
const location = (response: Response) => response.headers.get('location');

/** Inserts a session valid for `offsetMs` from the real clock and returns its identifier. */
async function seed(offsetMs: number, accessAheadMs: number | null = 900_000): Promise<string> {
  state.jar = fakeCookies();
  await createSession({
    userId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
    accessToken: 'ACCESS-secret',
    refreshToken: 'REFRESH-secret',
    expiresAt: new Date(Date.now() + offsetMs),
    accessTokenExpiresAt: new Date(Date.now() + (accessAheadMs ?? 0)),
  });
  if (accessAheadMs === null) {
    await getPrisma().$executeRawUnsafe(
      'UPDATE "bff"."session" SET access_token_expires_at = NULL',
    );
  }
  return state.jar.setCalls[0]?.[1] as string;
}

const DAY = 86_400_000;
const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const okAccount = { fullName: 'Олена Петренко', email: 'o@example.com', emailVerified: true };
const renewed = {
  accessToken: 'ACCESS-renewed',
  accessTokenExpiresAt: new Date(Date.now() + 900_000).toISOString(),
  refreshToken: 'REFRESH-renewed',
  sessionExpiresAt: new Date(Date.now() + 30 * DAY).toISOString(),
};

type Reply = Response | Error;
/** Routes the two NestJS calls of this handler: refresh and account. */
function nest({
  refresh = json(renewed),
  account = json(okAccount),
}: {
  refresh?: Reply;
  account?: Reply;
}) {
  fetchMock.mockImplementation(async (input) => {
    const reply = new URL(String(input)).pathname === '/api/v1/auth/refresh' ? refresh : account;
    if (reply instanceof Error) throw reply;
    return reply.clone();
  });
}
const calls = (path: string) =>
  fetchMock.mock.calls.filter(([url]) => new URL(String(url)).pathname === path) as [
    string,
    RequestInit,
  ][];
const timeoutError = () => new DOMException('timed out', 'TimeoutError');

interface Stored {
  access_token: string;
  refresh_token: string;
  expires_at: Date;
  access_token_expires_at: Date | null;
}
const stored = () =>
  getPrisma().$queryRawUnsafe<Stored[]>(
    'SELECT access_token, refresh_token, expires_at, access_token_expires_at FROM "bff"."session"',
  );

beforeEach(async () => {
  state.jar = fakeCookies();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."session"');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
afterAll(async () => {
  await getPrisma().$disconnect();
});

const expired = (returnTo = '') => `/en/session-expired?reason=expired${returnTo}`;

describe('GET /api/session/clear (integration)', () => {
  it('sends a request without a session cookie to login with no params and no NestJS call (AC-4)', async () => {
    const response = await call(`?locale=en&returnTo=${encodeURIComponent('/en/goals')}`);

    expect(response.status).toBe(307);
    expect(location(response)).toBe(`${origin}/en/login`);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['an expired row', 'expired'],
    ['a cookie with no row', 'unknown'],
    ['a malformed cookie', 'malformed'],
    ['an empty cookie', 'empty'],
  ])(
    'ends %s locally: Session Expired reason=expired, row deleted, cookie cleared, no NestJS call (AC-4)',
    async (_name, kind) => {
      const id = await seed(DAY);
      if (kind === 'expired') {
        await getPrisma().$executeRawUnsafe(
          `UPDATE "bff"."session" SET expires_at = now() - interval '1 second'`,
        );
      }
      const value = { expired: id, unknown: 'U'.repeat(43), malformed: 'bad', empty: '' }[
        kind
      ] as string;
      state.jar = fakeCookies({ [COOKIE]: value });

      const response = await call(`?locale=en&returnTo=${encodeURIComponent('/en/goals?x=1')}`);

      expect(response.status).toBe(307);
      expect(location(response)).toBe(`${origin}${expired('&returnTo=%2Fen%2Fgoals%3Fx%3D1')}`);
      expect(await count()).toBe(kind === 'expired' ? 0 : 1);
      expect(state.jar.setCalls).toEqual([clearing]);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('redirects a valid session NestJS accepts to the dashboard and deletes nothing (AC-3, AC-4)', async () => {
    const id = await seed(DAY);
    state.jar = fakeCookies({ [COOKIE]: id });
    nest({});

    const response = await call('?locale=uk');

    expect(response.status).toBe(307);
    expect(location(response)).toBe(`${origin}/uk/dashboard`);
    expect(await count()).toBe(1);
    expect(state.jar.setCalls).toHaveLength(0);
  });

  it.each([
    ['session_invalid', 'replaced'],
    ['session_expired', 'expired'],
  ])(
    'ends a session NestJS refuses with %s: reason=%s, row deleted, cookie cleared (AC-2, AC-4)',
    async (code, reason) => {
      const id = await seed(DAY);
      state.jar = fakeCookies({ [COOKIE]: id });
      nest({ account: json({ code }, 401) });

      const response = await call(
        `?locale=en&returnTo=${encodeURIComponent('/en/dashboard?tab=1')}`,
      );

      expect(response.status).toBe(307);
      expect(location(response)).toBe(
        `${origin}/en/session-expired?reason=${reason}&returnTo=%2Fen%2Fdashboard%3Ftab%3D1`,
      );
      expect(await count()).toBe(0);
      expect(state.jar.setCalls).toEqual([clearing]);
    },
  );

  it('uses the requested locale in the Session Expired URL (AC-4)', async () => {
    const id = await seed(DAY);
    state.jar = fakeCookies({ [COOKIE]: id });
    nest({ account: json({ code: 'session_invalid' }, 401) });

    const response = await call(`?locale=uk&returnTo=${encodeURIComponent('/uk/goals')}`);

    expect(location(response)).toBe(
      `${origin}/uk/session-expired?reason=replaced&returnTo=%2Fuk%2Fgoals`,
    );
  });

  it.each([
    ['an external URL', 'https://evil.com'],
    ['a protocol-relative URL', '//evil.com'],
    ['a path without a locale', '/dashboard'],
    ['an encoded dot-segment escape', '/en/%2e%2e//evil.com'],
  ])('drops an invalid returnTo (%s) (AC-4)', async (_name, returnTo) => {
    const id = await seed(DAY);
    state.jar = fakeCookies({ [COOKIE]: id });
    nest({ account: json({ code: 'session_expired' }, 401) });

    const response = await call(`?locale=en&returnTo=${encodeURIComponent(returnTo)}`);

    expect(location(response)).toBe(`${origin}${expired()}`);
  });

  it('asks NestJS for the account with the stored access token as Bearer when it is fresh (AC-1)', async () => {
    const id = await seed(DAY);
    state.jar = fakeCookies({ [COOKIE]: id });
    nest({});

    await call('?locale=uk');

    expect(calls('/api/v1/auth/refresh')).toHaveLength(0);
    const [[url, init]] = calls('/api/v1/account') as [[string, RequestInit]];
    expect(new URL(url).pathname).toBe('/api/v1/account');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-secret');
  });

  it.each([
    ['an access expiry 10 s ahead', 10_000],
    ['an unknown access expiry', null],
  ])(
    'renews with the stored refresh token before the account call for %s (AC-1, AC-7)',
    async (_name, ahead) => {
      const id = await seed(DAY, ahead);
      const [before] = await stored();
      state.jar = fakeCookies({ [COOKIE]: id });
      nest({});

      const response = await call('?locale=en');

      const [[, refreshInit]] = calls('/api/v1/auth/refresh') as [[string, RequestInit]];
      expect(refreshInit.body).toBe(JSON.stringify({ refreshToken: 'REFRESH-secret' }));
      const [[, accountInit]] = calls('/api/v1/account') as [[string, RequestInit]];
      expect(new Headers(accountInit.headers).get('authorization')).toBe('Bearer ACCESS-renewed');
      const [after] = await stored();
      expect(after).toEqual({
        access_token: 'ACCESS-renewed',
        refresh_token: 'REFRESH-renewed',
        access_token_expires_at: new Date(renewed.accessTokenExpiresAt),
        expires_at: before?.expires_at,
      });
      expect(location(response)).toBe(`${origin}/en/dashboard`);
      expect(state.jar.setCalls).toHaveLength(0);
    },
  );

  it.each([
    ['session_invalid', 'replaced'],
    ['session_expired', 'expired'],
  ])(
    'ends the session when the refresh answers 401 %s, with no account call (AC-2, AC-4)',
    async (code, reason) => {
      const id = await seed(DAY, 10_000);
      state.jar = fakeCookies({ [COOKIE]: id });
      nest({ refresh: json({ code }, 401) });

      const response = await call('?locale=en');

      expect(location(response)).toBe(`${origin}/en/session-expired?reason=${reason}`);
      expect(await count()).toBe(0);
      expect(state.jar.setCalls).toEqual([clearing]);
      expect(calls('/api/v1/account')).toHaveLength(0);
    },
  );

  it('does not refresh a second time after a 401 on the account call that followed a renewal (AC-2)', async () => {
    const id = await seed(DAY, 10_000);
    state.jar = fakeCookies({ [COOKIE]: id });
    nest({ account: json({ code: 'session_invalid' }, 401) });

    const response = await call('?locale=en');

    expect(calls('/api/v1/auth/refresh')).toHaveLength(1);
    expect(calls('/api/v1/account')).toHaveLength(1);
    expect(location(response)).toBe(`${origin}/en/session-expired?reason=replaced`);
    expect(await count()).toBe(0);
  });

  it.each([
    ['a refresh 500', { refresh: json({ code: 'internal' }, 500) }],
    ['a refresh network error', { refresh: new Error('network') }],
    ['a refresh timeout', { refresh: timeoutError() }],
    ['a refresh with another 401 code', { refresh: json({ code: 'invalid_credentials' }, 401) }],
  ])(
    'keeps the session unchanged and goes to the dashboard on %s (AC-3)',
    async (_name, replies) => {
      const id = await seed(DAY, 10_000);
      const before = await stored();
      state.jar = fakeCookies({ [COOKIE]: id });
      nest(replies);

      const response = await call('?locale=en');

      expect(location(response)).toBe(`${origin}/en/dashboard`);
      expect(await stored()).toEqual(before);
      expect(state.jar.setCalls).toHaveLength(0);
      expect(calls('/api/v1/account')).toHaveLength(0);
    },
  );

  it.each([
    ['a 500', json({ code: 'internal' }, 500)],
    ['another 401 code', json({ code: 'invalid_credentials' }, 401)],
    ['a 503 without a body', new Response('', { status: 503 })],
    ['a network error', new Error('network')],
    ['a timeout', timeoutError()],
  ])(
    'keeps a valid session and goes to the dashboard when the account call answers %s (AC-3)',
    async (_name, account) => {
      const id = await seed(DAY);
      const before = await stored();
      state.jar = fakeCookies({ [COOKIE]: id });
      nest({ account });

      const response = await call('?locale=en');

      expect(response.status).toBe(307);
      expect(location(response)).toBe(`${origin}/en/dashboard`);
      expect(await count()).toBe(1);
      expect(await stored()).toEqual(before);
      expect(state.jar.setCalls).toHaveLength(0);
    },
  );

  it.each([
    ['', '/en/login'],
    ['?locale=fr', '/en/login'],
    ['?locale=UK', '/en/login'],
    ['?locale=//evil.com', '/en/login'],
  ])('falls back to en for %j (AC-4)', async (query, target) => {
    const response = await call(query);

    expect(location(response)).toBe(`${origin}${target}`);
  });

  it.each([
    ['a valid session', 'valid'],
    ['a refused session', 'refused'],
    ['a stale cookie', 'stale'],
    ['a renewed session', 'renewed'],
  ])(
    'returns an empty body and no credential or hash in headers or cookie writes for %s (AC-2, AC-4)',
    async (_name, kind) => {
      const id = await seed(DAY, kind === 'renewed' ? 10_000 : 900_000);
      state.jar = fakeCookies({ [COOKIE]: kind === 'stale' ? 'U'.repeat(43) : id });
      if (kind === 'refused') nest({ account: json({ code: 'session_invalid' }, 401) });
      else nest({});

      const response = await call('?locale=en');

      expect(await response.text()).toBe('');
      const visible = JSON.stringify([[...response.headers.entries()], state.jar.setCalls]);
      for (const secret of [
        'ACCESS-secret',
        'REFRESH-secret',
        'ACCESS-renewed',
        'REFRESH-renewed',
        sha256(id),
      ]) {
        expect(visible).not.toContain(secret);
      }
    },
  );
});

describe('GET /api/session/clear on a request origin other than APP_ORIGIN (US-00-35 AC-3)', () => {
  const PUBLIC_ORIGIN = 'https://app.example.test';
  const callFrom = (query: string) =>
    GET(new NextRequest(`http://localhost:3000/api/session/clear${query}`));

  beforeEach(() => {
    vi.stubEnv('APP_ORIGIN', PUBLIC_ORIGIN);
  });

  it('sends a request without a session cookie to Login on APP_ORIGIN (AC-3)', async () => {
    const response = await callFrom('?locale=en');

    expect(response.status).toBe(307);
    expect(location(response)).toBe(`${PUBLIC_ORIGIN}/en/login`);
  });

  it('sends a session NestJS accepts to the Dashboard on APP_ORIGIN (AC-3)', async () => {
    const id = await seed(DAY);
    state.jar = fakeCookies({ [COOKIE]: id });
    nest({});

    const response = await callFrom('?locale=uk');

    expect(response.status).toBe(307);
    expect(location(response)).toBe(`${PUBLIC_ORIGIN}/uk/dashboard`);
  });

  it('sends an outage of the account call to the Dashboard on APP_ORIGIN (AC-3)', async () => {
    const id = await seed(DAY);
    state.jar = fakeCookies({ [COOKIE]: id });
    nest({ account: json({ code: 'internal' }, 500) });

    const response = await callFrom('?locale=en');

    expect(response.status).toBe(307);
    expect(location(response)).toBe(`${PUBLIC_ORIGIN}/en/dashboard`);
  });

  it('sends a refused session to Session Expired with reason and returnTo on APP_ORIGIN (AC-3)', async () => {
    const id = await seed(DAY);
    state.jar = fakeCookies({ [COOKIE]: id });
    nest({ account: json({ code: 'session_invalid' }, 401) });

    const response = await callFrom(`?locale=en&returnTo=${encodeURIComponent('/en/goals')}`);

    expect(response.status).toBe(307);
    expect(location(response)).toBe(
      `${PUBLIC_ORIGIN}/en/session-expired?reason=replaced&returnTo=%2Fen%2Fgoals`,
    );
  });
});
