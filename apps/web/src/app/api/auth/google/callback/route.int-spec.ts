// @vitest-environment node
import { createHash } from 'node:crypto';
import { NextRequest } from 'next/server';
import { beginGoogleFlow } from '@/lib/auth/google-flow';
import { createSession } from '@/lib/auth/session';
import { getPrisma } from '@/lib/db/prisma';
import { fakeCookies } from '@/test/fake-cookies';
import { GET } from './route';

const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));
vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));

const SESSION_COOKIE = '__Host-session';
const FLOW_COOKIE = '__Host-google-flow';
const LOCALE_COOKIE = 'locale';
const origin = process.env.APP_ORIGIN as string;
const apiUrl = `${process.env.API_BASE_URL}/api/v1/auth/google/sign-in`;
const USER_ID = '0190f5b8-5c2e-7a3b-9d4f-0a1b2c3d4e5f';
const DAY_MS = 86_400_000;
const CODE = 'GOOGLE-CODE-SECRET';
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

const b64url = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const jwt = (payload: unknown) => `${b64url({ alg: 'HS256' })}.${b64url(payload)}.sig`;
const ACCESS = jwt({ sub: USER_ID });
const REFRESH = 'REFRESH-opaque-secret';
const apiOk = (overrides: Record<string, unknown> = {}, ahead = 14 * DAY_MS) => ({
  accessToken: ACCESS,
  accessTokenExpiresAt: new Date(Date.now() + 900_000).toISOString(),
  refreshToken: REFRESH,
  sessionExpiresAt: new Date(Date.now() + ahead).toISOString(),
  isNewAccount: false,
  ...overrides,
});

const fetchMock = vi.fn<typeof fetch>();
const apiReplies = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  fetchMock.mockImplementation(async () => new Response(JSON.stringify(body), { status, headers }));
const outgoing = () => fetchMock.mock.calls[0] as [string, RequestInit];
const outgoingBody = () => JSON.parse(outgoing()[1].body as string) as Record<string, unknown>;

type Started = { id: string; state: string; nonce: string; codeVerifier: string };
type FlowInput = {
  origin?: string;
  locale?: string;
  timeZone?: string;
  reason?: string;
  returnTo?: string;
};

/** Runs the real `beginGoogleFlow`, which writes the row and the flow cookie into the shared jar. */
async function startFlow(input: FlowInput = {}, now?: Date): Promise<Started> {
  const url = await beginGoogleFlow({ origin: 'login', locale: 'en', ...input }, now);
  const id = state.jar.store.get(FLOW_COOKIE)?.value as string;
  const [row] = await getPrisma().$queryRawUnsafe<{ code_verifier: string }[]>(
    'SELECT code_verifier FROM "bff"."google_auth_flow" WHERE id_hash = $1',
    sha256(id),
  );
  const { searchParams } = new URL(url as string);
  return {
    id,
    state: searchParams.get('state') as string,
    nonce: searchParams.get('nonce') as string,
    codeVerifier: row?.code_verifier as string,
  };
}

const query = (flow: Started, extra: Record<string, string> = {}) =>
  `?${new URLSearchParams({ code: CODE, state: flow.state, ...extra })}`;
const call = (search: string, headers: Record<string, string> = {}) =>
  GET(new NextRequest(`${origin}/api/auth/google/callback${search}`, { headers }));
const destination = (response: Response) => {
  const url = new URL(response.headers.get('location') as string);
  expect(url.origin).toBe(origin);
  return { pathname: url.pathname, params: Object.fromEntries(url.searchParams) };
};

const count = async (table: 'session' | 'google_auth_flow') =>
  Number(
    (
      await getPrisma().$queryRawUnsafe<{ n: bigint }[]>(
        `SELECT count(*) AS n FROM "bff"."${table}"`,
      )
    )[0]?.n,
  );
const sessionCookieWrites = () => state.jar.setCalls.filter(([name]) => name === SESSION_COOKIE);
const flowCookieWrites = () => state.jar.setCalls.filter(([name]) => name === FLOW_COOKIE);
const clearedFlowCookie = [
  FLOW_COOKIE,
  '',
  { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 0 },
];

async function expectFailure(
  response: Response,
  expected: { pathname: string; params: Record<string, string> },
) {
  expect(response.status).toBe(302);
  expect(destination(response)).toEqual(expected);
  expect(await count('session')).toBe(0);
  expect(sessionCookieWrites()).toHaveLength(0);
  expect(flowCookieWrites().at(-1)).toEqual(clearedFlowCookie);
}
const failedLogin = { pathname: '/en/login', params: { 'google-error': 'failed' } };

const logSpies: ReturnType<typeof vi.spyOn>[] = [];
beforeEach(async () => {
  state.jar = fakeCookies();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('GOOGLE_CLIENT_ID', 'client-123.apps.googleusercontent.com');
  vi.stubEnv('GOOGLE_REDIRECT_URI', `${origin}/api/auth/google/callback`);
  for (const method of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    logSpies.push(vi.spyOn(console, method).mockImplementation(() => {}));
  }
  await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."google_auth_flow"');
  await getPrisma().$executeRawUnsafe('DELETE FROM "bff"."session"');
});
afterEach(() => {
  logSpies.length = 0;
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
afterAll(async () => {
  await getPrisma().$disconnect();
});

describe('GET /api/auth/google/callback success (integration)', () => {
  it('creates the BFF session, consumes the flow and sends a new account to Welcome (AC-3, AC-7)', async () => {
    const flow = await startFlow({ locale: 'en' });
    const body = apiOk({ isNewAccount: true });
    apiReplies(body);

    const response = await call(query(flow));

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe(`${origin}/en/welcome`);
    const sessions = await getPrisma().$queryRawUnsafe<{ user_id: string; expires_at: Date }[]>(
      'SELECT user_id::text AS user_id, expires_at FROM "bff"."session"',
    );
    expect(sessions).toHaveLength(1);
    expect(sessions[0]?.user_id).toBe(USER_ID);
    expect(sessions[0]?.expires_at.getTime()).toBe(new Date(body.sessionExpiresAt).getTime());
    expect(sessionCookieWrites()).toHaveLength(1);
    expect(sessionCookieWrites()[0]?.[2]).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
    });
    expect(await count('google_auth_flow')).toBe(0);
    expect(flowCookieWrites().at(-1)).toEqual(clearedFlowCookie);
  });

  it.each([
    ['a new account from Login', 'login', 'en', undefined, true, '/en/welcome'],
    ['a new account from Registration in uk', 'register', 'uk', undefined, true, '/uk/welcome'],
    [
      'a new account from Session Expired',
      'session-expired',
      'uk',
      '/uk/goals?x=1',
      true,
      '/uk/welcome',
    ],
    ['an existing account from Login', 'login', 'uk', undefined, false, '/uk/dashboard'],
    ['an existing account from Registration', 'register', 'en', undefined, false, '/en/dashboard'],
    [
      'Session Expired with returnTo, stored locale wins',
      'session-expired',
      'en',
      '/uk/goals?x=1',
      false,
      '/en/goals?x=1',
    ],
    [
      'Session Expired with an auth-page returnTo',
      'session-expired',
      'en',
      '/en/login',
      false,
      '/en/dashboard',
    ],
    [
      'Session Expired without returnTo',
      'session-expired',
      'en',
      undefined,
      false,
      '/en/dashboard',
    ],
  ])('redirects %s (AC-3)', async (_name, from, locale, returnTo, isNewAccount, expected) => {
    const flow = await startFlow({ origin: from, locale, returnTo });
    apiReplies(apiOk({ isNewAccount }));

    const response = await call(query(flow));

    const { pathname, params } = destination(response);
    expect(response.status).toBe(302);
    expect(pathname + (Object.keys(params).length ? `?${new URLSearchParams(params)}` : '')).toBe(
      expected,
    );
    expect(await count('session')).toBe(1);
  });

  it('calls the api once with exactly code, codeVerifier, nonce, locale and timeZone (AC-3)', async () => {
    const flow = await startFlow({ locale: 'uk', timeZone: 'Europe/Kyiv' });
    apiReplies(apiOk());

    await call(query(flow));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(outgoing()[0]).toBe(apiUrl);
    expect(outgoing()[1].method).toBe('POST');
    expect(outgoingBody()).toEqual({
      code: CODE,
      codeVerifier: flow.codeVerifier,
      nonce: flow.nonce,
      locale: 'uk',
      timeZone: 'Europe/Kyiv',
    });
  });

  it('leaves timeZone out of the api body when none was stored (AC-3)', async () => {
    const flow = await startFlow({ locale: 'en' });
    apiReplies(apiOk());

    await call(query(flow));

    expect(outgoingBody()).toEqual({
      code: CODE,
      codeVerifier: flow.codeVerifier,
      nonce: flow.nonce,
      locale: 'en',
    });
  });

  it('sends the rightmost X-Forwarded-For entry as X-Client-Ip and ignores a browser X-Client-Ip (AC-3)', async () => {
    const flow = await startFlow();
    apiReplies(apiOk());

    await call(query(flow), {
      'x-forwarded-for': '198.51.100.1, 203.0.113.7',
      'x-client-ip': '6.6.6.6',
    });

    expect(new Headers(outgoing()[1].headers).get('x-client-ip')).toBe('203.0.113.7');
  });

  it('sends no X-Client-Ip without X-Forwarded-For (AC-3)', async () => {
    const flow = await startFlow();
    apiReplies(apiOk());

    await call(query(flow), { 'x-client-ip': '6.6.6.6' });

    expect(new Headers(outgoing()[1].headers).has('x-client-ip')).toBe(false);
  });

  it('replaces the session of an older session cookie (AC-3)', async () => {
    await createSession({
      userId: USER_ID,
      accessToken: 'OLD-ACCESS',
      refreshToken: 'OLD-REFRESH',
      expiresAt: new Date(Date.now() + DAY_MS),
      accessTokenExpiresAt: new Date(Date.now() + 900_000),
    });
    const oldId = state.jar.store.get(SESSION_COOKIE)?.value as string;
    const flow = await startFlow();
    apiReplies(apiOk());

    await call(query(flow));

    const hashes = (
      await getPrisma().$queryRawUnsafe<{ id_hash: string }[]>(
        'SELECT id_hash FROM "bff"."session"',
      )
    ).map((row) => row.id_hash);
    expect(hashes).toHaveLength(1);
    expect(hashes).not.toContain(sha256(oldId));
  });
});

describe('GET /api/auth/google/callback failures (integration)', () => {
  const flip = (value: string) => `${value.slice(0, -1)}${value.endsWith('A') ? 'B' : 'A'}`;
  const causes: [string, (flow: Started) => string, number][] = [
    ['Google returns error=access_denied', (f) => query(f, { error: 'access_denied' }), 0],
    [
      'Google returns an error without a code',
      (f) => `?${new URLSearchParams({ error: 'access_denied', state: f.state })}`,
      0,
    ],
    ['code is missing', (f) => `?${new URLSearchParams({ state: f.state })}`, 0],
    ['code is empty', (f) => query(f, { code: '' }), 0],
    ['state is missing', () => `?${new URLSearchParams({ code: CODE })}`, 0],
    ['state is empty', (f) => query(f, { state: '' }), 0],
    ['state differs by one character', (f) => query(f, { state: flip(f.state) }), 0],
    ['state is shorter', (f) => query(f, { state: f.state.slice(0, -1) }), 0],
    ['state is longer', (f) => query(f, { state: `${f.state}A` }), 0],
  ];

  it.each(causes)(
    'answers 302 to Login with google-error=failed, no session and no api call when %s (AC-4)',
    async (_name, arrange, apiCalls) => {
      const flow = await startFlow();

      const response = await call(arrange(flow));

      await expectFailure(response, failedLogin);
      expect(fetchMock).toHaveBeenCalledTimes(apiCalls);
      expect(await count('google_auth_flow')).toBe(0);
    },
  );

  const apiCauses: [string, () => void][] = [
    ['a 401 google_sign_in_failed', () => apiReplies({ code: 'google_sign_in_failed' }, 401)],
    ['a 400 validation_failed', () => apiReplies({ code: 'validation_failed' }, 400)],
    ['a 500', () => apiReplies({ code: 'internal_error' }, 500)],
    [
      'a 503 without a body',
      () => fetchMock.mockImplementation(async () => new Response(null, { status: 503 })),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new Error('network'))],
    ['a timeout', () => fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'))],
    ['a 200 missing refreshToken', () => apiReplies(apiOk({ refreshToken: undefined }))],
    ['a 200 with a string isNewAccount', () => apiReplies(apiOk({ isNewAccount: 'true' }))],
    ['a 200 without isNewAccount', () => apiReplies(apiOk({ isNewAccount: undefined }))],
    [
      'a 200 with a non-JSON body',
      () => fetchMock.mockImplementation(async () => new Response('<html>', { status: 200 })),
    ],
    [
      'a 200 whose access token has no UUID subject, so no BFF session',
      () => apiReplies(apiOk({ accessToken: jwt({ sub: 'not-a-uuid' }) })),
    ],
    ['a 200 whose session deadline is 500 ms ahead', () => apiReplies(apiOk({}, 500))],
  ];

  it.each(apiCauses)(
    'answers 302 to Login with google-error=failed and no session when NestJS gives %s (AC-4)',
    async (_name, arrange) => {
      const flow = await startFlow();
      arrange();

      const response = await call(query(flow));

      await expectFailure(response, failedLogin);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(await count('google_auth_flow')).toBe(0);
    },
  );

  it('forwards a code of 3000 characters: NestJS, not the BFF, decides (AC-4)', async () => {
    const flow = await startFlow();
    apiReplies({ code: 'validation_failed' }, 400);

    const response = await call(query(flow, { code: 'C'.repeat(3000) }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(outgoingBody().code).toBe('C'.repeat(3000));
    await expectFailure(response, failedLogin);
  });

  it('goes to Login when there is no flow cookie, and calls nothing (AC-4)', async () => {
    const flow = await startFlow();
    state.jar = fakeCookies();

    const response = await call(query(flow));

    await expectFailure(response, failedLogin);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('goes to Login in the locale cookie language when there is no flow cookie (AC-4)', async () => {
    const flow = await startFlow();
    state.jar = fakeCookies({ [LOCALE_COOKIE]: 'uk' });

    const response = await call(query(flow), { cookie: `${LOCALE_COOKIE}=uk` });

    await expectFailure(response, { pathname: '/uk/login', params: { 'google-error': 'failed' } });
  });

  it('goes to Login for a well-formed cookie whose row does not exist (AC-4)', async () => {
    const flow = await startFlow();
    state.jar = fakeCookies({ [FLOW_COOKIE]: 'Z'.repeat(43) });

    const response = await call(query(flow));

    await expectFailure(response, failedLogin);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('treats a malformed flow cookie as no flow (AC-4)', async () => {
    const flow = await startFlow();
    state.jar = fakeCookies({ [FLOW_COOKIE]: 'not-a-flow-id' });

    const response = await call(query(flow));

    await expectFailure(response, failedLogin);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // The `expiresAt = now` boundary is covered in google-flow.spec.ts and the repository int-spec:
  // the route has no clock to inject, so this row expired one second before the callback.
  it('treats an expired row as missing: Login, not the starting page of the row (AC-4, AC-7)', async () => {
    const flow = await startFlow(
      { origin: 'register', locale: 'uk' },
      new Date(Date.now() - 601_000),
    );

    const response = await call(query(flow));

    await expectFailure(response, failedLogin);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await count('google_auth_flow')).toBe(0);
  });

  it('fails a second callback with the same cookie, and creates the session only once (AC-4, AC-7)', async () => {
    const flow = await startFlow();
    apiReplies(apiOk());
    const first = await call(query(flow));
    expect(first.status).toBe(302);
    state.jar.store.set(FLOW_COOKIE, flow.id);
    state.jar.setCalls.length = 0;

    const second = await call(query(flow));

    expect(destination(second)).toEqual(failedLogin);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(await count('session')).toBe(1);
    expect(sessionCookieWrites()).toHaveLength(0);
  });

  it('fails the callback of the first of two flows started in one browser, on state (AC-4)', async () => {
    const first = await startFlow();
    await startFlow();

    const response = await call(query(first));

    await expectFailure(response, failedLogin);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [
      'Login',
      { origin: 'login', locale: 'en' },
      { pathname: '/en/login', params: { 'google-error': 'failed' } },
    ],
    [
      'Registration',
      { origin: 'register', locale: 'uk' },
      { pathname: '/uk/register', params: { 'google-error': 'failed' } },
    ],
    [
      'Session Expired with reason and returnTo',
      {
        origin: 'session-expired',
        locale: 'uk',
        reason: 'replaced',
        returnTo: '/uk/goals?x=1&y=2',
      },
      {
        pathname: '/uk/session-expired',
        params: { reason: 'replaced', returnTo: '/uk/goals?x=1&y=2', 'google-error': 'failed' },
      },
    ],
    [
      'Session Expired without reason or returnTo',
      { origin: 'session-expired', locale: 'en' },
      { pathname: '/en/session-expired', params: { 'google-error': 'failed' } },
    ],
  ])(
    'returns to the starting page %s with only what it needs (AC-4)',
    async (_name, input, expected) => {
      const flow = await startFlow(input);
      apiReplies({ code: 'google_sign_in_failed' }, 401);

      const response = await call(query(flow));

      await expectFailure(response, expected);
    },
  );
});

describe('GET /api/auth/google/callback rate limit (integration)', () => {
  it.each([
    [
      'Login',
      { origin: 'login', locale: 'en' },
      { pathname: '/en/login', params: { 'google-error': 'rate-limited' } },
    ],
    [
      'Session Expired',
      { origin: 'session-expired', locale: 'uk', reason: 'expired', returnTo: '/uk/goals' },
      {
        pathname: '/uk/session-expired',
        params: { reason: 'expired', returnTo: '/uk/goals', 'google-error': 'rate-limited' },
      },
    ],
  ])(
    'returns to %s with google-error=rate-limited and carries no wait time (AC-5)',
    async (_name, input, expected) => {
      const flow = await startFlow(input);
      apiReplies({ code: 'rate_limited' }, 429, { 'Retry-After': '4173' });

      const response = await call(query(flow));

      await expectFailure(response, expected);
      expect(response.headers.get('location')).not.toContain('4173');
      expect(response.headers.get('retry-after')).toBeNull();
    },
  );
});

describe('GET /api/auth/google/callback secrecy (integration)', () => {
  const outcomes: [string, () => void, string][] = [
    ['a new account', () => apiReplies(apiOk({ isNewAccount: true })), 'ok'],
    ['an existing account', () => apiReplies(apiOk()), 'ok'],
    ['a 401', () => apiReplies({ code: 'google_sign_in_failed' }, 401), 'fail'],
    ['a 429', () => apiReplies({ code: 'rate_limited' }, 429, { 'Retry-After': '4173' }), 'fail'],
    ['a 500', () => apiReplies({}, 500), 'fail'],
    ['a state mismatch', () => undefined, 'bad-state'],
    ['a Google error', () => undefined, 'google-error'],
  ];

  it.each(outcomes)(
    'keeps every secret out of the Location, the body and the headers for %s, and sets no-store (AC-6)',
    async (_name, arrange, kind) => {
      const flow = await startFlow({ timeZone: 'Europe/Kyiv' });
      arrange();
      const search =
        kind === 'bad-state'
          ? query(flow, {
              state: `${flow.state.slice(0, -1)}${flow.state.endsWith('A') ? 'B' : 'A'}`,
            })
          : kind === 'google-error'
            ? query(flow, { error: 'access_denied' })
            : query(flow);

      const response = await call(search);

      expect(response.status).toBe(302);
      expect(await response.text()).toBe('');
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(response.headers.get('referrer-policy')).toBe('no-referrer');
      const visible = JSON.stringify([...response.headers.entries()]);
      for (const secret of [CODE, flow.state, flow.nonce, flow.codeVerifier, ACCESS, REFRESH]) {
        expect(visible).not.toContain(secret);
      }
      for (const [, , options] of state.jar.setCalls) {
        expect(options).toMatchObject({ httpOnly: true });
      }
    },
  );

  it('keeps every secret out of the Location when there is no flow at all (AC-6)', async () => {
    const flow = await startFlow();
    state.jar = fakeCookies();

    const response = await call(query(flow));

    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('referrer-policy')).toBe('no-referrer');
    const visible = JSON.stringify([...response.headers.entries()]);
    for (const secret of [CODE, flow.state, flow.nonce, flow.codeVerifier]) {
      expect(visible).not.toContain(secret);
    }
  });

  it('logs nothing, so the code, state and query string never reach a log (AC-6)', async () => {
    const flow = await startFlow();
    apiReplies(apiOk());
    await call(query(flow));
    const failing = await startFlow();
    apiReplies({ code: 'google_sign_in_failed' }, 401);
    await call(query(failing));

    for (const spy of logSpies) expect(spy).not.toHaveBeenCalled();
  });
});

describe('GET /api/auth/google/callback on a request origin other than APP_ORIGIN (US-00-35 AC-1)', () => {
  const PUBLIC_ORIGIN = 'https://app.example.test';
  const callFrom = (search: string) =>
    GET(new NextRequest(`http://localhost:3000/api/auth/google/callback${search}`));
  const publicDestination = (response: Response) => {
    expect(response.status).toBe(302);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(response.headers.get('referrer-policy')).toBe('no-referrer');
    const url = new URL(response.headers.get('location') as string);
    expect(url.origin).toBe(PUBLIC_ORIGIN);
    return url.pathname + url.search;
  };

  beforeEach(() => {
    vi.stubEnv('APP_ORIGIN', PUBLIC_ORIGIN);
  });

  it.each([
    ['a new account', { origin: 'login', locale: 'en' }, true, '/en/welcome'],
    ['a known account', { origin: 'login', locale: 'en' }, false, '/en/dashboard'],
    [
      'a known account returning from Session Expired',
      { origin: 'session-expired', locale: 'en', returnTo: '/en/goals?x=1' },
      false,
      '/en/goals?x=1',
    ],
  ])('redirects %s on APP_ORIGIN (AC-1)', async (_name, input, isNewAccount, expected) => {
    const flow = await startFlow(input);
    apiReplies(apiOk({ isNewAccount }));

    const response = await callFrom(query(flow));

    expect(publicDestination(response)).toBe(expected);
  });

  const failures: [string, (flow: Started) => Promise<string> | string, string][] = [
    ['no flow cookie', (f) => ((state.jar = fakeCookies()), query(f)), 'failed'],
    ['an error param', (f) => query(f, { error: 'access_denied' }), 'failed'],
    ['a missing code', (f) => `?${new URLSearchParams({ state: f.state })}`, 'failed'],
    [
      'a state that differs by one character',
      (f) => query(f, { state: `${f.state.slice(0, -1)}${f.state.endsWith('A') ? 'B' : 'A'}` }),
      'failed',
    ],
    ['an api 500', (f) => (apiReplies({ code: 'internal_error' }, 500), query(f)), 'failed'],
    [
      'a session that is not established',
      (f) => (apiReplies(apiOk({ accessToken: jwt({ sub: 'not-a-uuid' }) })), query(f)),
      'failed',
    ],
    [
      'an api 429',
      (f) => (apiReplies({ code: 'rate_limited' }, 429, { 'Retry-After': '4173' }), query(f)),
      'rate-limited',
    ],
  ];

  it.each(failures)('redirects %s to Login on APP_ORIGIN (AC-1)', async (_name, arrange, kind) => {
    const flow = await startFlow();

    const response = await callFrom(await arrange(flow));

    expect(publicDestination(response)).toBe(`/en/login?google-error=${kind}`);
  });
});
