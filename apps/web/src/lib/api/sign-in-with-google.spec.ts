// @vitest-environment node
import { signInWithGoogle } from './sign-in-with-google';

const credentials = {
  accessToken: 'ACCESS',
  accessTokenExpiresAt: '2026-11-24T12:15:00.000Z',
  refreshToken: 'REFRESH',
  sessionExpiresAt: '2026-12-24T12:00:00.000Z',
};
const ok = { ...credentials, isNewAccount: true };
const body = {
  code: 'GOOGLE-CODE',
  codeVerifier: 'V'.repeat(43),
  nonce: 'N'.repeat(43),
  locale: 'uk' as const,
  timeZone: 'Europe/Kyiv',
};
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const reply = (payload: unknown, status = 200, headers: Record<string, string> = {}) =>
  fetchMock.mockImplementation(
    async () => new Response(JSON.stringify(payload), { status, headers }),
  );
const sent = () => fetchMock.mock.calls[0] as [string, RequestInit];
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };

describe('signInWithGoogle request', () => {
  it('posts once to the api sign-in URL with a JSON body of the five fields (AC-3)', async () => {
    reply(ok);

    await signInWithGoogle(body, '203.0.113.7');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = sent();
    expect(url).toBe('http://localhost:3001/api/v1/auth/google/sign-in');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual(body);
    const headers = new Headers(init.headers);
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.get('x-client-ip')).toBe('203.0.113.7');
    expect(headers.has('cookie')).toBe(false);
    expect(headers.has('authorization')).toBe(false);
  });

  it('rebuilds the body from fields: an extra input field is not sent (AC-3, AC-6)', async () => {
    reply(ok);

    await signInWithGoogle({ ...body, role: 'admin' } as typeof body, null);

    expect(JSON.parse(sent()[1].body as string)).toEqual(body);
  });

  it('omits timeZone from the body when it is absent (AC-3)', async () => {
    reply(ok);
    const { timeZone, ...withoutTimeZone } = body;
    void timeZone;

    await signInWithGoogle(withoutTimeZone, null);

    expect(JSON.parse(sent()[1].body as string)).toEqual(withoutTimeZone);
  });

  it('omits X-Client-Ip when the client ip is null (AC-3)', async () => {
    reply(ok);

    await signInWithGoogle(body, null);

    expect(new Headers(sent()[1].headers).has('x-client-ip')).toBe(false);
  });

  it('aborts after 5000 ms: the fetch signal comes from AbortSignal.timeout(5000) (AC-4)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    reply(ok);

    await signInWithGoogle(body, null);

    expect(timeout).toHaveBeenCalledWith(5000);
    expect(sent()[1].signal).toBe(timeout.mock.results[0]?.value);
  });
});

describe('signInWithGoogle result', () => {
  it('returns only the four credentials and isNewAccount of a 200 (AC-3)', async () => {
    reply({ ...ok, extra: 'dropped' });

    expect(await signInWithGoogle(body, null)).toEqual({
      ok: true,
      data: { credentials, isNewAccount: true },
    });
  });

  it('keeps isNewAccount false (AC-3)', async () => {
    reply({ ...ok, isNewAccount: false });

    expect(await signInWithGoogle(body, null)).toEqual({
      ok: true,
      data: { credentials, isNewAccount: false },
    });
  });

  it.each(Object.keys(credentials))(
    'returns unexpected when %s is missing (AC-4)',
    async (field) => {
      reply({ ...ok, [field]: undefined });

      expect(await signInWithGoogle(body, null)).toMatchObject(unexpected);
    },
  );

  it.each(Object.keys(credentials))(
    'returns unexpected when %s is not a string (AC-4)',
    async (field) => {
      reply({ ...ok, [field]: 42 });

      expect(await signInWithGoogle(body, null)).toMatchObject(unexpected);
    },
  );

  it.each([
    ['missing', undefined],
    ['a string', 'true'],
    ['a number', 1],
    ['null', null],
  ])('returns unexpected when isNewAccount is %s (AC-4)', async (_name, isNewAccount) => {
    reply({ ...ok, isNewAccount });

    expect(await signInWithGoogle(body, null)).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON 200 (AC-4)', async () => {
    fetchMock.mockImplementation(async () => new Response('<html>', { status: 200 }));

    expect(await signInWithGoogle(body, null)).toMatchObject(unexpected);
  });

  it('maps a 401 google_sign_in_failed to that code (AC-4)', async () => {
    reply({ code: 'google_sign_in_failed' }, 401);

    expect(await signInWithGoogle(body, null)).toMatchObject({
      ok: false,
      status: 401,
      error: { code: 'google_sign_in_failed' },
    });
  });

  it.each([
    ['invalid_credentials', 401],
    ['session_expired', 401],
    ['google_sign_in_failed', 403],
  ])(
    'returns unexpected for the unexpected pair %s with status %i (AC-4)',
    async (code, status) => {
      reply({ code }, status);

      expect(await signInWithGoogle(body, null)).toMatchObject(unexpected);
    },
  );

  it('maps a 429 rate_limited to 429 (AC-5)', async () => {
    reply({ code: 'rate_limited' }, 429, { 'Retry-After': '30' });

    expect(await signInWithGoogle(body, null)).toMatchObject({
      ok: false,
      status: 429,
      error: { code: 'rate_limited' },
    });
  });

  it.each([
    ['a 400 validation_failed', { code: 'validation_failed' }, 400],
    [
      'a 400 validation_failed with fieldErrors',
      { code: 'validation_failed', fieldErrors: { code: ['is_string'] } },
      400,
    ],
    ['a 500', { code: 'internal_error' }, 500],
    ['a 503 without a code', {}, 503],
  ])('returns unexpected for %s (AC-4)', async (_name, payload, status) => {
    reply(payload, status);

    expect(await signInWithGoogle(body, null)).toMatchObject(unexpected);
  });

  it('never throws and does not retry when fetch rejects (AC-4)', async () => {
    fetchMock.mockRejectedValue(new Error('network'));

    expect(await signInWithGoogle(body, null)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns unexpected for a TimeoutError (AC-4)', async () => {
    fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'));

    expect(await signInWithGoogle(body, null)).toMatchObject(unexpected);
  });

  it('does not retry after a failure status (AC-4)', async () => {
    reply({ code: 'x' }, 503);

    await signInWithGoogle(body, null);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
