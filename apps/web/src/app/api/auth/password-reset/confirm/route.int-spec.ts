// @vitest-environment node
import { createSession } from '@/lib/auth/session';
import { getPrisma } from '@/lib/db/prisma';
import { fakeCookies } from '@/test/fake-cookies';
import { POST } from './route';

const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
  repositoryFails: false,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));
vi.mock('@/lib/db/session-repository', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/db/session-repository')>();
  return {
    ...original,
    deleteLockedSession: (hash: string) =>
      state.repositoryFails
        ? Promise.reject(new Error('db down'))
        : original.deleteLockedSession(hash),
  };
});

const COOKIE = '__Host-session';
const origin = process.env.APP_ORIGIN as string;
const confirmUrl = `${process.env.API_BASE_URL}/api/v1/auth/password-reset/confirm`;
const signOutUrl = `${process.env.API_BASE_URL}/api/v1/auth/sign-out`;
const USER_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const ACCESS = 'ACCESS-secret-credential';
const REFRESH = 'REFRESH-secret-credential';
const body = { token: 'tok-SECRET_123', password: 'Abcdef1!', passwordConfirmation: 'Abcdef1!' };
const CLEARING = [
  COOKIE,
  '',
  { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 },
];

const outcomes = {
  confirm: () => new Response(null, { status: 204 }),
  signOut: () => new Response(null, { status: 204 }),
};
const fetchMock = vi.fn<typeof fetch>();
let rowsWhenSignOutRan: number | null = null;

const count = async () =>
  Number(
    (
      await getPrisma().$queryRawUnsafe<{ n: bigint }[]>(
        'SELECT count(*) AS n FROM "bff"."session"',
      )
    )[0]?.n,
  );

const call = () =>
  POST(
    new Request(`${origin}/api/auth/password-reset/confirm`, {
      method: 'POST',
      headers: { origin, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );

const signOutCalls = () => fetchMock.mock.calls.filter(([url]) => String(url) === signOutUrl);

/** Inserts a live session and leaves a fresh jar that carries its cookie. */
async function seed(): Promise<string> {
  state.jar = fakeCookies();
  await createSession({
    userId: USER_ID,
    accessToken: ACCESS,
    refreshToken: REFRESH,
    expiresAt: new Date(Date.now() + 86_400_000),
    accessTokenExpiresAt: new Date(Date.now() + 900_000),
  });
  const id = state.jar.setCalls.at(-1)?.[1] as string;
  state.jar = fakeCookies({ [COOKIE]: id });
  return id;
}

beforeEach(async () => {
  state.jar = fakeCookies();
  state.repositoryFails = false;
  outcomes.confirm = () => new Response(null, { status: 204 });
  outcomes.signOut = () => new Response(null, { status: 204 });
  rowsWhenSignOutRan = null;
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (input) => {
    const url = String(input);
    if (url === confirmUrl) return outcomes.confirm();
    if (url === signOutUrl) {
      rowsWhenSignOutRan = await count();
      return outcomes.signOut();
    }
    throw new Error(`unexpected fetch ${url}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."session"');
});
afterEach(() => {
  vi.unstubAllGlobals();
});
afterAll(async () => {
  await getPrisma().$disconnect();
});

describe('POST /api/auth/password-reset/confirm (integration, US-01-10-web)', () => {
  describe('a session exists and NestJS confirms (AC-2, AC-7)', () => {
    it('deletes the row before the revoke, revokes its refresh token, clears the cookies and answers 204', async () => {
      await seed();

      const response = await call();

      expect(response.status).toBe(204);
      expect(await response.text()).toBe('');
      expect(await count()).toBe(0);
      expect(rowsWhenSignOutRan).toBe(0);
      expect(signOutCalls()).toHaveLength(1);
      expect((signOutCalls()[0] as [string, RequestInit])[1].body).toBe(
        JSON.stringify({ refreshToken: REFRESH }),
      );
      expect(state.jar.setCalls.at(-1)).toEqual(CLEARING);
    });

    it('sends the confirm call without any session credential and exposes none in the answer', async () => {
      await seed();

      const response = await call();

      const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(JSON.parse(init.body as string)).toEqual(body);
      const headers = new Headers(init.headers);
      expect(headers.has('authorization')).toBe(false);
      expect(headers.has('cookie')).toBe(false);
      const visible = JSON.stringify([await response.text(), [...response.headers.entries()]]);
      for (const secret of [ACCESS, REFRESH, USER_ID, body.token, body.password]) {
        expect(visible).not.toContain(secret);
      }
    });

    it.each([
      ['a 500', () => (outcomes.signOut = () => new Response('{}', { status: 500 }))],
      [
        'a timeout',
        () =>
          (outcomes.signOut = () => {
            throw new DOMException('timeout', 'TimeoutError');
          }),
      ],
      [
        'a network error',
        () =>
          (outcomes.signOut = () => {
            throw new TypeError('fetch failed');
          }),
      ],
    ])(
      'still answers 204 with the row gone when the revoke fails with %s',
      async (_name, arrange) => {
        await seed();
        arrange();

        const response = await call();

        expect(response.status).toBe(204);
        expect(await count()).toBe(0);
        expect(signOutCalls()).toHaveLength(1);
        expect(state.jar.setCalls.at(-1)).toEqual(CLEARING);
      },
    );
  });

  describe('no usable session (AC-2, AC-7)', () => {
    it('answers 204 with no revoke when the request carries no cookie, leaving other rows', async () => {
      await seed();
      state.jar = fakeCookies();

      const response = await call();

      expect(response.status).toBe(204);
      expect(signOutCalls()).toHaveLength(0);
      expect(await count()).toBe(1);
    });

    it('answers 204, makes no revoke and clears the cookie when deleting the row fails', async () => {
      await seed();
      state.repositoryFails = true;

      const response = await call();

      expect(response.status).toBe(204);
      expect(signOutCalls()).toHaveLength(0);
      expect(state.jar.setCalls.at(-1)).toEqual(CLEARING);
    });
  });

  describe('a refused confirm never touches the session (AC-2, AC-3)', () => {
    it.each([
      [
        '422 expired',
        () =>
          (outcomes.confirm = () =>
            new Response(JSON.stringify({ code: 'password_reset_link_expired' }), { status: 422 })),
        422,
      ],
      [
        '422 invalid',
        () =>
          (outcomes.confirm = () =>
            new Response(JSON.stringify({ code: 'password_reset_link_invalid' }), { status: 422 })),
        422,
      ],
      ['500', () => (outcomes.confirm = () => new Response('{}', { status: 500 })), 500],
    ])(
      'leaves the row, the cookie and the refresh token for %s',
      async (_name, arrange, status) => {
        await seed();
        const cookiesBefore = state.jar.setCalls.length;
        arrange();

        const response = await call();

        expect(response.status).toBe(status);
        expect(await count()).toBe(1);
        expect(state.jar.setCalls).toHaveLength(cookiesBefore);
        expect(signOutCalls()).toHaveLength(0);
      },
    );
  });
});
