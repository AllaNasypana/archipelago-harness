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

const COOKIE = '__Host-session';
const origin = 'http://localhost:3000';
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
async function seed(offsetMs: number): Promise<string> {
  state.jar = fakeCookies();
  await createSession({
    userId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
    accessToken: 'ACCESS-secret',
    refreshToken: 'REFRESH-secret',
    expiresAt: new Date(Date.now() + offsetMs),
  });
  return state.jar.setCalls[0]?.[1] as string;
}

const fetchMock = vi.fn<typeof fetch>();
const replyAccount = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));
const okAccount = { fullName: 'Олена Петренко', email: 'o@example.com', emailVerified: true };

beforeEach(async () => {
  state.jar = fakeCookies();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."session"');
});
afterEach(() => {
  vi.unstubAllGlobals();
});
afterAll(async () => {
  await getPrisma().$disconnect();
});

describe('GET /api/session/clear (integration)', () => {
  it('deletes the row of an unknown-or-stale cookie, clears it and redirects to login (AC-3d)', async () => {
    const id = await seed(86_400_000);
    await getPrisma().$executeRawUnsafe(
      `UPDATE "bff"."session" SET expires_at = now() - interval '1 second'`,
    );
    state.jar = fakeCookies({ [COOKIE]: id });

    const response = await call('?locale=en');

    expect(response.status).toBe(307);
    expect(location(response)).toBe(`${origin}/en/login`);
    expect(await count()).toBe(0);
    expect(state.jar.setCalls).toEqual([clearing]);
  });

  it('clears an unknown cookie and redirects to /uk/login for ?locale=uk (AC-3d)', async () => {
    state.jar = fakeCookies({ [COOKIE]: 'U'.repeat(43) });

    const response = await call('?locale=uk');

    expect(response.status).toBe(307);
    expect(location(response)).toBe(`${origin}/uk/login`);
    expect(state.jar.setCalls).toEqual([clearing]);
  });

  it('redirects a valid session NestJS accepts to the dashboard and deletes nothing (AC-3d, AC-6)', async () => {
    const id = await seed(86_400_000);
    state.jar = fakeCookies({ [COOKIE]: id });
    replyAccount(okAccount);

    const response = await call('?locale=uk');

    expect(response.status).toBe(307);
    expect(location(response)).toBe(`${origin}/uk/dashboard`);
    expect(await count()).toBe(1);
    expect(state.jar.setCalls).toHaveLength(0);
  });

  it('ends a valid row whose credential NestJS refuses with session_invalid (AC-6)', async () => {
    const id = await seed(86_400_000);
    state.jar = fakeCookies({ [COOKIE]: id });
    replyAccount({ code: 'session_invalid' }, 401);

    const response = await call('?locale=en');

    expect(response.status).toBe(307);
    expect(location(response)).toBe(`${origin}/en/login`);
    expect(await count()).toBe(0);
    expect(state.jar.setCalls).toEqual([clearing]);
  });

  it('asks NestJS for the account with the stored access token as Bearer (AC-6)', async () => {
    const id = await seed(86_400_000);
    state.jar = fakeCookies({ [COOKIE]: id });
    replyAccount({ code: 'session_invalid' }, 401);

    await call('?locale=uk');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new URL(url).pathname).toBe('/api/v1/account');
    expect(init.method).toBe('GET');
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-secret');
  });

  it('redirects to /uk/login when it ends the session of ?locale=uk (AC-6)', async () => {
    const id = await seed(86_400_000);
    state.jar = fakeCookies({ [COOKIE]: id });
    replyAccount({ code: 'session_invalid' }, 401);

    const response = await call('?locale=uk');

    expect(location(response)).toBe(`${origin}/uk/login`);
  });

  it.each([
    ['a 500', () => replyAccount({ code: 'internal' }, 500)],
    ['another 401 code', () => replyAccount({ code: 'invalid_credentials' }, 401)],
    ['a 503 without a body', () => fetchMock.mockResolvedValue(new Response('', { status: 503 }))],
    ['a network error', () => fetchMock.mockRejectedValue(new Error('network'))],
  ])('keeps a valid session and goes to the dashboard when NestJS answers %s, so there is no loop (AC-7)', async (_name, arrange) => {
    const id = await seed(86_400_000);
    state.jar = fakeCookies({ [COOKIE]: id });
    arrange();

    const response = await call('?locale=en');

    expect(response.status).toBe(307);
    expect(location(response)).toBe(`${origin}/en/dashboard`);
    expect(await count()).toBe(1);
    expect(state.jar.setCalls).toHaveLength(0);
  });

  it.each([
    ['an expired row', 'expired'],
    ['an unknown cookie', 'unknown'],
    ['no cookie', 'none'],
  ])('does not call NestJS for %s and goes to login (AC-6)', async (_name, kind) => {
    const id = await seed(86_400_000);
    if (kind === 'expired') {
      await getPrisma().$executeRawUnsafe(
        `UPDATE "bff"."session" SET expires_at = now() - interval '1 second'`,
      );
    }
    state.jar = fakeCookies(
      kind === 'expired' ? { [COOKIE]: id } : kind === 'unknown' ? { [COOKIE]: 'U'.repeat(43) } : {},
    );

    const response = await call('?locale=en');

    expect(location(response)).toBe(`${origin}/en/login`);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['', '/en/login'],
    ['?locale=fr', '/en/login'],
    ['?locale=UK', '/en/login'],
    ['?locale=//evil.com', '/en/login'],
  ])('falls back to en for %j (AC-3d)', async (query, target) => {
    const response = await call(query);

    expect(location(response)).toBe(`${origin}${target}`);
  });

  it.each([
    ['a valid session', 'valid'],
    ['a refused session', 'refused'],
    ['a stale cookie', 'stale'],
  ])(
    'returns an empty body and no credential or hash in headers or cookie writes for %s (AC-2, AC-6)',
    async (_name, kind) => {
      const id = await seed(86_400_000);
      state.jar = fakeCookies({ [COOKIE]: kind === 'stale' ? 'U'.repeat(43) : id });
      if (kind === 'valid') replyAccount(okAccount);
      if (kind === 'refused') replyAccount({ code: 'session_invalid' }, 401);

      const response = await call('?locale=en');

      expect(await response.text()).toBe('');
      const visible = JSON.stringify([[...response.headers.entries()], state.jar.setCalls]);
      for (const secret of ['ACCESS-secret', 'REFRESH-secret', sha256(id)]) {
        expect(visible).not.toContain(secret);
      }
    },
  );
});
