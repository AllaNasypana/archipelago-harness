// @vitest-environment node
import { createHash } from 'node:crypto';
import { createSession } from '@/lib/auth/session';
import { getPrisma } from '@/lib/db/prisma';
import { fakeCookies } from '@/test/fake-cookies';
import { POST } from './route';

const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));
vi.mock('next/server', () => ({ connection: async () => undefined }));

const COOKIE = '__Host-session';
const origin = process.env.APP_ORIGIN as string;
const DAY = 86_400_000;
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

/** Inserts a session valid for `offsetMs` and returns its identifier. */
async function seed(offsetMs: number, accessAheadMs = 900_000): Promise<string> {
  state.jar = fakeCookies();
  await createSession({
    userId: '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f',
    accessToken: 'ACCESS-secret',
    refreshToken: 'REFRESH-secret',
    expiresAt: new Date(Date.now() + offsetMs),
    accessTokenExpiresAt: new Date(Date.now() + accessAheadMs),
  });
  return state.jar.setCalls[0]?.[1] as string;
}

const fetchMock = vi.fn<typeof fetch>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const renewed = {
  accessToken: 'ACCESS-renewed',
  accessTokenExpiresAt: new Date(Date.now() + 900_000).toISOString(),
  refreshToken: 'REFRESH-renewed',
  sessionExpiresAt: new Date(Date.now() + 30 * DAY).toISOString(),
};

/** Routes the two NestJS calls of this handler: refresh and the resend. */
function nest(resend: Response = new Response(null, { status: 204 })) {
  fetchMock.mockImplementation(async (input) =>
    new URL(String(input)).pathname === '/api/v1/auth/refresh' ? json(renewed) : resend.clone(),
  );
}
const calls = (path: string) =>
  fetchMock.mock.calls.filter(([url]) => new URL(String(url)).pathname === path) as [
    string,
    RequestInit,
  ][];
const RESEND_PATH = '/api/v1/account/verification-email';

const post = () =>
  POST(
    new Request(`${origin}/api/account/verification-email`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ locale: 'uk' }),
    }),
  );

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

describe('POST /api/account/verification-email (integration)', () => {
  it('sends the stored access token and leaves the row and the cookie alone on a 204 (AC-6)', async () => {
    const id = await seed(DAY);
    state.jar = fakeCookies({ [COOKIE]: id });
    nest();

    const response = await post();

    expect(response.status).toBe(204);
    const [[, init]] = calls(RESEND_PATH) as [[string, RequestInit]];
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-secret');
    expect(init.body).toBe('{"locale":"uk"}');
    expect(calls('/api/v1/auth/refresh')).toHaveLength(0);
    expect(await count()).toBe(1);
    expect(state.jar.setCalls).toHaveLength(0);
  });

  it.each([
    ['session_expired', 'session_expired'],
    ['session_invalid', 'session_invalid'],
  ])(
    'ends the session when NestJS answers 401 %s: row deleted, cookie cleared (AC-6)',
    async (code) => {
      const id = await seed(DAY);
      state.jar = fakeCookies({ [COOKIE]: id });
      nest(json({ code }, 401));

      const response = await post();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code });
      expect(await count()).toBe(0);
      expect(state.jar.setCalls).toEqual([clearing]);
    },
  );

  it('answers 401 session_expired for a lapsed row without calling NestJS and deletes it (AC-6)', async () => {
    const id = await seed(DAY);
    await getPrisma().$executeRawUnsafe(
      `UPDATE "bff"."session" SET expires_at = now() - interval '1 second'`,
    );
    state.jar = fakeCookies({ [COOKIE]: id });
    nest();

    const response = await post();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_expired' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await count()).toBe(0);
    expect(state.jar.setCalls).toEqual([clearing]);
  });

  it('answers 401 session_missing without a cookie and without a NestJS call (AC-6)', async () => {
    nest();

    const response = await post();

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'session_missing' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps the session on 409 and 429 answers (AC-6)', async () => {
    const id = await seed(DAY);
    state.jar = fakeCookies({ [COOKIE]: id });
    nest(json({ code: 'email_already_verified' }, 409));
    expect((await post()).status).toBe(409);
    nest(
      new Response(JSON.stringify({ code: 'rate_limited' }), {
        status: 429,
        headers: { 'Retry-After': '9' },
      }),
    );
    const limited = await post();

    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBe('9');
    expect(await count()).toBe(1);
    expect(state.jar.setCalls).toHaveLength(0);
  });

  it('renews a near-expiry access token once, then sends the renewed token (AC-6)', async () => {
    const id = await seed(DAY, 10_000);
    state.jar = fakeCookies({ [COOKIE]: id });
    nest();

    const response = await post();

    expect(response.status).toBe(204);
    const [[, refreshInit]] = calls('/api/v1/auth/refresh') as [[string, RequestInit]];
    expect(refreshInit.body).toBe(JSON.stringify({ refreshToken: 'REFRESH-secret' }));
    const [[, init]] = calls(RESEND_PATH) as [[string, RequestInit]];
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer ACCESS-renewed');
  });

  it('returns no credential or hash in headers, body or cookie writes (AC-6)', async () => {
    const id = await seed(DAY, 10_000);
    state.jar = fakeCookies({ [COOKIE]: id });
    nest(json({ code: 'session_invalid' }, 401));

    const response = await post();

    const visible = JSON.stringify([
      await response.text(),
      [...response.headers.entries()],
      state.jar.setCalls,
    ]);
    for (const secret of [
      'ACCESS-secret',
      'REFRESH-secret',
      'ACCESS-renewed',
      'REFRESH-renewed',
      sha256(id),
    ]) {
      expect(visible).not.toContain(secret);
    }
  });
});
