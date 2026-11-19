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
const apiUrl = `${process.env.API_BASE_URL}/api/v1/auth/register`;
const USER_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const OTHER_USER_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e60';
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

const formBody = {
  fullName: 'Ada Lovelace',
  email: 'ada@example.com',
  password: 'Abcdef1!',
  passwordConfirmation: 'Abcdef1!',
  acceptTerms: true,
  timeZone: 'Europe/Kyiv',
  locale: 'uk',
};

const fetchMock = vi.fn<typeof fetch>();
const apiReplies = (body: unknown, status = 201, headers: Record<string, string> = {}) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status, headers }));

type Init = { origin?: string | null; body?: string; headers?: Record<string, string> };
function call({ origin: requestOrigin = origin, body, headers = {} }: Init = {}) {
  const requestHeaders = new Headers({ 'content-type': 'application/json', ...headers });
  if (requestOrigin !== null) requestHeaders.set('origin', requestOrigin);
  return POST(
    new Request(`${origin}/api/auth/register`, {
      method: 'POST',
      headers: requestHeaders,
      body: body ?? JSON.stringify(formBody),
    }),
  );
}
const post = (payload: unknown, headers: Record<string, string> = {}) =>
  call({ body: JSON.stringify(payload), headers });

async function rows() {
  return getPrisma().$queryRawUnsafe<{ user_id: string }[]>(
    'SELECT user_id::text AS user_id FROM "bff"."session"',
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

describe('POST /api/auth/register (integration)', () => {
  describe('success (AC-4)', () => {
    it('answers 204 with no body, writes one session row for the token subject and sets one cookie', async () => {
      apiReplies(apiOk());

      const response = await call();

      expect(response.status).toBe(204);
      expect(await response.text()).toBe('');
      const [row, ...rest] = await rows();
      expect(rest).toHaveLength(0);
      expect(row?.user_id).toBe(USER_ID);
      expect(state.jar.setCalls).toHaveLength(1);
      const [name, , options] = state.jar.setCalls[0] ?? [];
      expect(name).toBe(COOKIE);
      expect(options).toMatchObject({ httpOnly: true, secure: true, sameSite: 'lax', path: '/' });
    });

    it('calls the api once at API_BASE_URL with a rebuilt body: trimmed, no extra keys, timeZone and locale forwarded', async () => {
      apiReplies(apiOk());

      await post({
        ...formBody,
        fullName: '  Ada Lovelace ',
        email: ' ada@example.com ',
        role: 'admin',
      });

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(outgoing()[0]).toBe(apiUrl);
      expect(outgoing()[1].method).toBe('POST');
      expect(JSON.parse(outgoing()[1].body as string)).toEqual(formBody);
    });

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

    it('replaces the row of an existing session cookie under a fresh id (D3, session fixation)', async () => {
      apiReplies(apiOk());
      await call();
      const oldId = state.jar.setCalls[0]?.[1] as string;
      state.jar = fakeCookies({ [COOKIE]: oldId });
      apiReplies(apiOk({ accessToken: jwt({ sub: OTHER_USER_ID }) }));

      const response = await call();

      expect(response.status).toBe(204);
      expect(await rows()).toEqual([{ user_id: OTHER_USER_ID }]);
      expect(state.jar.setCalls).toHaveLength(1);
      expect(state.jar.setCalls[0]?.[1]).not.toBe(oldId);
    });
  });

  describe('request guard and body (AC-2)', () => {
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

    it.each([
      ['a non-JSON body', 'not json', { code: 'validation_failed' }],
      ['an array', '[]', { code: 'validation_failed' }],
      [
        'an empty object',
        '{}',
        {
          code: 'validation_failed',
          fieldErrors: {
            fullName: ['is_string'],
            email: ['is_string'],
            password: ['is_string'],
            passwordConfirmation: ['is_string'],
            acceptTerms: ['equals'],
          },
        },
      ],
      [
        'a missing consent',
        JSON.stringify({ ...formBody, acceptTerms: undefined }),
        { code: 'validation_failed', fieldErrors: { acceptTerms: ['equals'] } },
      ],
      [
        'a false consent',
        JSON.stringify({ ...formBody, acceptTerms: false }),
        { code: 'validation_failed', fieldErrors: { acceptTerms: ['equals'] } },
      ],
      [
        'a mismatched confirmation',
        JSON.stringify({ ...formBody, passwordConfirmation: 'nope' }),
        { code: 'validation_failed', fieldErrors: { passwordConfirmation: ['matches_password'] } },
      ],
      [
        'a bad email and a short name',
        JSON.stringify({ ...formBody, email: 'x', fullName: 'A' }),
        {
          code: 'validation_failed',
          fieldErrors: { fullName: ['min_length'], email: ['is_email'] },
        },
      ],
    ])('answers 400 for %s and does not call the api', async (_name, body, expected) => {
      const response = await call({ body });

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual(expected);
      expect(fetchMock).not.toHaveBeenCalled();
      await expectNothingWritten();
    });
  });

  describe('api failures (AC-3, AC-6)', () => {
    it('maps a 409 email_already_registered to 409 with fieldErrors.email, no row, no cookie (AC-3)', async () => {
      apiReplies({ code: 'email_already_registered' }, 409);

      const response = await call();

      expect(response.status).toBe(409);
      expect(await response.json()).toEqual({
        code: 'email_already_registered',
        fieldErrors: { email: ['email_already_registered'] },
      });
      await expectNothingWritten();
    });

    it('maps a 429 with Retry-After to 429 rate_limited and the same header (AC-6)', async () => {
      apiReplies({ code: 'rate_limited' }, 429, { 'Retry-After': '30' });

      const response = await call();

      expect(response.status).toBe(429);
      expect(await response.json()).toEqual({ code: 'rate_limited' });
      expect(response.headers.get('retry-after')).toBe('30');
      await expectNothingWritten();
    });

    it('maps a 429 without Retry-After to 429 without the header (AC-6)', async () => {
      apiReplies({ code: 'rate_limited' }, 429);

      const response = await call();

      expect(response.status).toBe(429);
      expect(response.headers.get('retry-after')).toBeNull();
      await expectNothingWritten();
    });

    it.each<[string, () => void]>([
      ['an api 500', () => apiReplies({}, 500)],
      ['an api 503', () => apiReplies({}, 503)],
      ['an unknown code', () => apiReplies({ code: 'whatever' }, 418)],
      ['a 400 without fieldErrors', () => apiReplies({ code: 'validation_failed' }, 400)],
      ['a rejected fetch', () => fetchMock.mockRejectedValue(new Error('network'))],
    ])('answers 500 unexpected for %s with no row and no cookie (AC-6)', async (_name, arrange) => {
      arrange();

      const response = await call();

      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ code: 'unexpected' });
      await expectNothingWritten();
    });
  });

  describe('201 but no session (AC-5)', () => {
    it.each<[string, () => void]>([
      ['an access token without a sub', () => apiReplies(apiOk({ accessToken: jwt({}) }))],
      ['a sub that is not a UUID', () => apiReplies(apiOk({ accessToken: jwt({ sub: 'x' }) }))],
      [
        'an accessTokenExpiresAt that is not a date',
        () => apiReplies(apiOk({ accessTokenExpiresAt: 'x' })),
      ],
      ['a sessionExpiresAt that is not a date', () => apiReplies(apiOk({ sessionExpiresAt: 'x' }))],
      ['a sessionExpiresAt in the past', () => apiReplies(apiOk({}, -DAY_MS))],
      ['a body missing refreshToken', () => apiReplies(apiOk({ refreshToken: undefined }))],
      [
        'a body that is not JSON',
        () => fetchMock.mockResolvedValue(new Response('<html>', { status: 201 })),
      ],
    ])(
      'answers 500 session_not_established for %s with no row and no cookie',
      async (_name, arrange) => {
        arrange();

        const response = await call();

        expect(response.status).toBe(500);
        expect(await response.json()).toEqual({ code: 'session_not_established' });
        await expectNothingWritten();
      },
    );
  });

  describe('nothing sensitive reaches the browser (AGENTS.md section 7)', () => {
    const sessionExpiresAt = '2099-01-01T00:00:00.000Z';
    const cases: [string, () => void][] = [
      ['204', () => apiReplies(apiOk({ sessionExpiresAt }, 20 * DAY_MS))],
      ['409', () => apiReplies({ code: 'email_already_registered' }, 409)],
      ['429', () => apiReplies({ code: 'rate_limited' }, 429, { 'Retry-After': '30' })],
      ['500 session_not_established', () => apiReplies(apiOk({ accessTokenExpiresAt: 'x' }))],
    ];

    it.each(cases)(
      'a %s response carries no token, user id or sessionExpiresAt',
      async (_name, arrange) => {
        arrange();

        const response = await call();

        const visible = JSON.stringify([await response.text(), [...response.headers.entries()]]);
        for (const secret of [ACCESS, REFRESH, USER_ID, sessionExpiresAt, formBody.password]) {
          expect(visible).not.toContain(secret);
        }
      },
    );
  });
});
