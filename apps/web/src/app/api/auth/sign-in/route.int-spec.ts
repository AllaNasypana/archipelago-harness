// @vitest-environment node
import { getPrisma } from '@/lib/db/prisma';
import { fakeCookies } from '@/test/fake-cookies';
import { POST } from './route';

const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));

const COOKIE = '__Host-session';
const origin = process.env.APP_ORIGIN as string;
const apiUrl = `${process.env.API_BASE_URL}/api/v1/auth/sign-in`;
const USER_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const DAY_MS = 86_400_000;

const b64url = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const jwt = (payload: unknown) => `${b64url({ alg: 'HS256' })}.${b64url(payload)}.sig`;
const ACCESS = jwt({ sub: USER_ID });
const REFRESH = 'REFRESH-opaque-secret';
const apiOk = (overrides: Record<string, unknown> = {}, ahead = 14 * DAY_MS) => ({
  accessToken: ACCESS,
  accessTokenExpiresAt: new Date(Date.now() + 900_000).toISOString(),
  refreshToken: REFRESH,
  sessionExpiresAt: new Date(Date.now() + ahead).toISOString(),
  ...overrides,
});

const fetchMock = vi.fn<typeof fetch>();
const apiReplies = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status, headers }));

type Init = { origin?: string | null; body?: string; headers?: Record<string, string> };
function call({ origin: requestOrigin = origin, body, headers = {} }: Init = {}) {
  const requestHeaders = new Headers({ 'content-type': 'application/json', ...headers });
  if (requestOrigin !== null) requestHeaders.set('origin', requestOrigin);
  return POST(
    new Request(`${origin}/api/auth/sign-in`, {
      method: 'POST',
      headers: requestHeaders,
      body: body ?? JSON.stringify({ email: 'a@b.c', password: 'secret' }),
    }),
  );
}
const post = (payload: unknown, headers: Record<string, string> = {}) =>
  call({ body: JSON.stringify(payload), headers });

async function rows() {
  return getPrisma().$queryRawUnsafe<{ user_id: string; expires_at: Date }[]>(
    'SELECT user_id::text AS user_id, expires_at FROM "bff"."session"',
  );
}
/** Separate from `rows()` so only the tests of the new column depend on the migration. */
async function accessExpiries() {
  return getPrisma().$queryRawUnsafe<{ access_token_expires_at: Date | null }[]>(
    'SELECT access_token_expires_at FROM "bff"."session"',
  );
}
const outgoing = () => fetchMock.mock.calls[0] as [string, RequestInit];

async function expectNothingWritten() {
  expect(await rows()).toHaveLength(0);
  expect(state.jar.setCalls).toHaveLength(0);
}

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

describe('POST /api/auth/sign-in (integration)', () => {
  describe('success', () => {
    it('answers 204 with no body, writes one session row and one session cookie (AC-2)', async () => {
      const response_ = apiOk({}, 14 * DAY_MS);
      apiReplies(response_);

      const response = await call();

      expect(response.status).toBe(204);
      expect(await response.text()).toBe('');
      const [row, ...rest] = await rows();
      expect(rest).toHaveLength(0);
      expect(row?.user_id).toBe(USER_ID);
      expect(row?.expires_at.getTime()).toBe(new Date(response_.sessionExpiresAt).getTime());
      expect(state.jar.setCalls).toHaveLength(1);
      const [name, , options] = state.jar.setCalls[0] ?? [];
      expect(name).toBe(COOKIE);
      expect(options).toMatchObject({ httpOnly: true, secure: true, sameSite: 'lax', path: '/' });
    });

    it('stores the NestJS access token expiry unchanged (AC-7)', async () => {
      const body = apiOk();
      apiReplies(body);

      await call();

      const [row] = await accessExpiries();
      expect(row?.access_token_expires_at?.getTime()).toBe(
        new Date(body.accessTokenExpiresAt).getTime(),
      );
    });

    it.each([
      ['14 days ahead', 14 * DAY_MS],
      ['40 days ahead, capped at 30', 40 * DAY_MS],
    ])(
      'sets the cookie Max-Age to the row deadline seconds plus 604 800 for sessionExpiresAt %s (AC-7)',
      async (_name, ahead) => {
        apiReplies(apiOk({}, ahead));

        await call();

        const [row] = await rows();
        const deadlineSeconds = Math.floor(((row?.expires_at.getTime() ?? 0) - Date.now()) / 1000);
        const options = state.jar.setCalls[0]?.[2] as { maxAge: number };
        expect(options.maxAge).toBeGreaterThanOrEqual(deadlineSeconds + 604_800);
        expect(options.maxAge).toBeLessThanOrEqual(deadlineSeconds + 604_800 + 2);
        expect(options.maxAge).toBeGreaterThan(Math.min(ahead, 30 * DAY_MS) / 1000 + 604_800 - 60);
      },
    );

    it('caps a 40-day sessionExpiresAt at 30 days (AC-2)', async () => {
      apiReplies(apiOk({}, 40 * DAY_MS));

      await call();

      const [row] = await rows();
      const ahead = (row?.expires_at.getTime() ?? 0) - Date.now();
      expect(ahead).toBeLessThanOrEqual(30 * DAY_MS);
      expect(ahead).toBeGreaterThan(30 * DAY_MS - 60_000);
    });

    it('calls the api once at API_BASE_URL with only email and password (AC-2)', async () => {
      apiReplies(apiOk());

      await call();

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(outgoing()[0]).toBe(apiUrl);
      expect(outgoing()[1].method).toBe('POST');
    });
  });

  describe('api failures', () => {
    it('maps a 401 invalid_credentials to 401 with no row and no cookie (AC-3)', async () => {
      apiReplies({ code: 'invalid_credentials' }, 401);

      const response = await call();

      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code: 'invalid_credentials' });
      await expectNothingWritten();
    });

    it('maps a 429 with Retry-After to 429 rate_limited and the same header (AC-4)', async () => {
      apiReplies({ code: 'rate_limited' }, 429, { 'Retry-After': '30' });

      const response = await call();

      expect(response.status).toBe(429);
      expect(await response.json()).toEqual({ code: 'rate_limited' });
      expect(response.headers.get('retry-after')).toBe('30');
      await expectNothingWritten();
    });

    it('maps a 429 without Retry-After to 429 without the header (AC-4)', async () => {
      apiReplies({ code: 'rate_limited' }, 429);

      const response = await call();

      expect(response.status).toBe(429);
      expect(response.headers.get('retry-after')).toBeNull();
      await expectNothingWritten();
    });

    it('passes a 400 validation_failed with fieldErrors through (AC-6b)', async () => {
      apiReplies({ code: 'validation_failed', fieldErrors: { email: ['max_length'] } }, 400);

      const response = await call();

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        code: 'validation_failed',
        fieldErrors: { email: ['max_length'] },
      });
      await expectNothingWritten();
    });
  });

  describe('unexpected failures answer 500 unexpected with no row and no cookie (AC-6c)', () => {
    const cases: [string, () => void][] = [
      ['an api 503', () => apiReplies({}, 503)],
      ['an api 400 without fieldErrors', () => apiReplies({ code: 'validation_failed' }, 400)],
      ['a rejected fetch', () => fetchMock.mockRejectedValue(new Error('network'))],
      ['a 200 missing refreshToken', () => apiReplies(apiOk({ refreshToken: undefined }))],
      [
        'an accessTokenExpiresAt that is not a date (AC-7)',
        () => apiReplies(apiOk({ accessTokenExpiresAt: 'not-a-date' })),
      ],
      ['a sessionExpiresAt that is not a date', () => apiReplies(apiOk({ sessionExpiresAt: 'x' }))],
      [
        'an access token without a string sub',
        () => apiReplies(apiOk({ accessToken: jwt({ sub: 1 }) })),
      ],
      ['a sessionExpiresAt 500 ms ahead', () => apiReplies(apiOk({}, 500))],
      [
        'a sub that is not a UUID',
        () => apiReplies(apiOk({ accessToken: jwt({ sub: 'not-a-uuid' }) })),
      ],
    ];

    it.each(cases)('%s', async (_name, arrange) => {
      arrange();

      const response = await call();

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ code: 'unexpected' });
      await expectNothingWritten();
    });
  });

  describe('request guard (AC-7a)', () => {
    it.each([
      ['no Origin', null],
      ['a foreign Origin', 'http://evil.com'],
    ])(
      'answers 403 origin_not_allowed for %s and does not call the api',
      async (_name, requestOrigin) => {
        const response = await call({ origin: requestOrigin });

        expect(response.status).toBe(403);
        expect(await response.json()).toEqual({ code: 'origin_not_allowed' });
        expect(fetchMock).not.toHaveBeenCalled();
        await expectNothingWritten();
      },
    );
  });

  describe('X-Client-Ip (AC-7b)', () => {
    it('sends the rightmost X-Forwarded-For entry and ignores a browser X-Client-Ip', async () => {
      apiReplies(apiOk());

      await call({
        headers: { 'x-forwarded-for': '198.51.100.1, 203.0.113.7', 'x-client-ip': '6.6.6.6' },
      });

      expect(new Headers(outgoing()[1].headers).get('x-client-ip')).toBe('203.0.113.7');
    });

    it('sends no X-Client-Ip without X-Forwarded-For, even if the browser sent one', async () => {
      apiReplies(apiOk());

      await call({ headers: { 'x-client-ip': '6.6.6.6' } });

      expect(new Headers(outgoing()[1].headers).has('x-client-ip')).toBe(false);
    });
  });

  describe('request body (AC-7c)', () => {
    it.each([
      ['a non-JSON body', 'not json', { code: 'validation_failed' }],
      ['an array', '[]', { code: 'validation_failed' }],
      [
        'an empty object',
        '{}',
        {
          code: 'validation_failed',
          fieldErrors: { email: ['is_string'], password: ['is_string'] },
        },
      ],
      [
        'a numeric email',
        '{"email":1,"password":"x"}',
        { code: 'validation_failed', fieldErrors: { email: ['is_string'] } },
      ],
      [
        'a blank email',
        '{"email":"   ","password":"x"}',
        { code: 'validation_failed', fieldErrors: { email: ['is_not_empty'] } },
      ],
    ])('answers 400 for %s and does not call the api', async (_name, body, expected) => {
      const response = await call({ body });

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual(expected);
      expect(fetchMock).not.toHaveBeenCalled();
      await expectNothingWritten();
    });

    it('rebuilds the outgoing body from email (trimmed) and password only', async () => {
      apiReplies(apiOk());

      await post({ email: '  a@b.c ', password: ' p ', role: 'admin' });

      expect(outgoing()[1].body).toBe('{"email":"a@b.c","password":" p "}');
    });
  });

  describe('nothing sensitive reaches the browser (AC-7d)', () => {
    const sessionExpiresAt = '2099-01-01T00:00:00.000Z';
    const cases: [string, () => void][] = [
      ['204', () => apiReplies(apiOk({ sessionExpiresAt }, 20 * DAY_MS))],
      [
        '400',
        () =>
          apiReplies({ code: 'validation_failed', fieldErrors: { email: ['max_length'] } }, 400),
      ],
      ['401', () => apiReplies({ code: 'invalid_credentials' }, 401)],
      ['429', () => apiReplies({ code: 'rate_limited' }, 429, { 'Retry-After': '30' })],
      ['500', () => apiReplies({}, 503)],
    ];

    it.each(cases)(
      'a %s response carries no token, user id or sessionExpiresAt',
      async (_name, arrange) => {
        arrange();

        const response = await call();

        const visible = JSON.stringify([await response.text(), [...response.headers.entries()]]);
        for (const secret of [ACCESS, REFRESH, USER_ID, sessionExpiresAt]) {
          expect(visible).not.toContain(secret);
        }
      },
    );

    it('a 403 response carries none of them either', async () => {
      const response = await call({ origin: 'http://evil.com' });

      const visible = JSON.stringify([await response.text(), [...response.headers.entries()]]);
      for (const secret of [ACCESS, REFRESH, USER_ID]) expect(visible).not.toContain(secret);
    });
  });
});
