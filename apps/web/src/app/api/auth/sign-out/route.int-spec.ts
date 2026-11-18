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
const apiUrl = `${process.env.API_BASE_URL}/api/v1/auth/sign-out`;
const USER_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const ACCESS = 'ACCESS-secret-credential';
const REFRESH = 'REFRESH-secret-credential';
const CLEARING = [
  COOKIE,
  '',
  { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 },
];

const fetchMock = vi.fn<typeof fetch>();

type Init = { origin?: string | null; body?: string };
function call({ origin: requestOrigin = origin, body }: Init = {}) {
  const headers = new Headers();
  if (requestOrigin !== null) headers.set('origin', requestOrigin);
  return POST(new Request(`${origin}/api/auth/sign-out`, { method: 'POST', headers, body }));
}

const count = async () =>
  Number(
    (
      await getPrisma().$queryRawUnsafe<{ n: bigint }[]>(
        'SELECT count(*) AS n FROM "bff"."session"',
      )
    )[0]?.n,
  );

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
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', fetchMock);
  await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."session"');
});
afterEach(() => {
  vi.unstubAllGlobals();
});
afterAll(async () => {
  await getPrisma().$disconnect();
});

describe('POST /api/auth/sign-out (integration)', () => {
  describe('success (AC-2)', () => {
    it('answers 204 with an empty body, deletes the row, clears the cookie and tells NestJS once', async () => {
      await seed();

      const response = await call();

      expect(response.status).toBe(204);
      expect(await response.text()).toBe('');
      expect(await count()).toBe(0);
      expect(state.jar.setCalls.at(-1)).toEqual(CLEARING);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toBe(apiUrl);
      expect(init.method).toBe('POST');
      expect(init.body).toBe(JSON.stringify({ refreshToken: REFRESH }));
    });

    it('ignores a request body and carries no credential in the response', async () => {
      await seed();

      const response = await call({ body: JSON.stringify({ refreshToken: 'FROM-BROWSER' }) });

      expect(response.status).toBe(204);
      expect((fetchMock.mock.calls[0] as [string, RequestInit])[1].body).toBe(
        JSON.stringify({ refreshToken: REFRESH }),
      );
      const visible = JSON.stringify([await response.text(), [...response.headers.entries()]]);
      for (const secret of [ACCESS, REFRESH, USER_ID]) expect(visible).not.toContain(secret);
    });
  });

  describe('NestJS outcomes never change the answer (AC-4)', () => {
    const cases: [string, () => void][] = [
      [
        'a 400 validation_failed',
        () =>
          fetchMock.mockResolvedValue(
            new Response(JSON.stringify({ code: 'validation_failed' }), { status: 400 }),
          ),
      ],
      ['a 500', () => fetchMock.mockResolvedValue(new Response('{}', { status: 500 }))],
      ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('timeout', 'TimeoutError'))],
      ['a network error', () => fetchMock.mockRejectedValue(new TypeError('fetch failed'))],
    ];

    it.each(cases)(
      'after %s answers 204, deletes the row and clears the cookie',
      async (_name, arrange) => {
        await seed();
        arrange();

        const response = await call();

        expect(response.status).toBe(204);
        expect(await count()).toBe(0);
        expect(state.jar.setCalls.at(-1)).toEqual(CLEARING);
      },
    );
  });

  describe('no usable session (AC-4)', () => {
    it.each([
      ['no cookie', () => ({})],
      ['a malformed cookie', () => ({ [COOKIE]: 'bad' })],
    ])(
      'with %s answers 204, calls no api, clears the cookie and leaves other rows',
      async (_name, cookies) => {
        await seed();
        state.jar = fakeCookies(cookies());

        const response = await call();

        expect(response.status).toBe(204);
        expect(fetchMock).not.toHaveBeenCalled();
        expect(state.jar.setCalls).toEqual([CLEARING]);
        expect(await count()).toBe(1);
      },
    );
  });

  describe('storage failure (AC-4)', () => {
    it('answers 500 unexpected, clears the cookie and does not call NestJS', async () => {
      await seed();
      state.repositoryFails = true;

      const response = await call();

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ code: 'unexpected' });
      expect(state.jar.setCalls.at(-1)).toEqual(CLEARING);
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  describe('request guard (AC-4)', () => {
    it.each([
      ['no Origin', null],
      ['a foreign Origin', 'http://evil.com'],
    ])(
      'answers 403 origin_not_allowed for %s and changes nothing',
      async (_name, requestOrigin) => {
        await seed();
        const cookiesBefore = state.jar.setCalls.length;

        const response = await call({ origin: requestOrigin });

        expect(response.status).toBe(403);
        expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
        expect(await count()).toBe(1);
        expect(state.jar.setCalls).toHaveLength(cookiesBefore);
        expect(fetchMock).not.toHaveBeenCalled();
      },
    );
  });
});
