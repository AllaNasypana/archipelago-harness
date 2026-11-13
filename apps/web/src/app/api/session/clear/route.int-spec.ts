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

beforeEach(async () => {
  state.jar = fakeCookies();
  await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."session"');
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

  it('redirects a valid session to the dashboard and deletes nothing (AC-3d)', async () => {
    const id = await seed(86_400_000);
    state.jar = fakeCookies({ [COOKIE]: id });

    const response = await call('?locale=uk');

    expect(response.status).toBe(307);
    expect(location(response)).toBe(`${origin}/uk/dashboard`);
    expect(await count()).toBe(1);
    expect(state.jar.setCalls).toHaveLength(0);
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
    ['a valid session', true],
    ['a stale cookie', false],
  ])(
    'returns an empty body and no credential or hash in headers or cookie writes for %s (AC-2)',
    async (_name, valid) => {
      const id = await seed(86_400_000);
      state.jar = fakeCookies({ [COOKIE]: valid ? id : 'U'.repeat(43) });

      const response = await call('?locale=en');

      expect(await response.text()).toBe('');
      const visible = JSON.stringify([[...response.headers.entries()], state.jar.setCalls]);
      for (const secret of ['ACCESS-secret', 'REFRESH-secret', sha256(id)]) {
        expect(visible).not.toContain(secret);
      }
    },
  );
});
