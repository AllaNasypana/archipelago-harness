// @vitest-environment node
import { register } from './register';

const ok = {
  accessToken: 'ACCESS',
  accessTokenExpiresAt: '2026-11-14T12:15:00.000Z',
  refreshToken: 'REFRESH',
  sessionExpiresAt: '2026-12-14T12:00:00.000Z',
};
const values = {
  fullName: 'Ada Lovelace',
  email: 'ada@example.com',
  password: ' Abcdef1! ',
  passwordConfirmation: ' Abcdef1! ',
  acceptTerms: true as const,
  timeZone: 'Europe/Kyiv',
  locale: 'uk' as const,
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

const reply = (body: unknown, status = 201, headers: Record<string, string> = {}) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status, headers }));
const sent = () => fetchMock.mock.calls[0] as [string, RequestInit];
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const notEstablished = { ok: false, status: 500, error: { code: 'session_not_established' } };

describe('register request (AC-4)', () => {
  it('posts once to the api register URL with a JSON content type (AC-4)', async () => {
    reply(ok);

    await register(values, '203.0.113.7');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = sent();
    expect(url).toBe('http://localhost:3001/api/v1/auth/register');
    expect(init.method).toBe('POST');
    const headers = new Headers(init.headers);
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.has('cookie')).toBe(false);
    expect(headers.has('authorization')).toBe(false);
  });

  it('sends a body of the seven named fields only, so an extra key never reaches NestJS (AC-4)', async () => {
    reply(ok);
    const withExtra = { ...values, role: 'admin' };

    await register(withExtra, null);

    expect(JSON.parse(sent()[1].body as string)).toEqual(values);
  });

  it('leaves timeZone and locale out of the body when they are undefined (AC-4)', async () => {
    reply(ok);

    await register({ ...values, timeZone: undefined, locale: undefined }, null);

    const body = JSON.parse(sent()[1].body as string) as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual([
      'acceptTerms',
      'email',
      'fullName',
      'password',
      'passwordConfirmation',
    ]);
  });

  it.each([
    ['sets X-Client-Ip when the client ip is known', '203.0.113.7', '203.0.113.7'],
    ['omits X-Client-Ip when the client ip is null', null, null],
  ])('%s (AC-4)', async (_name, clientIp, expected) => {
    reply(ok);

    await register(values, clientIp);

    expect(new Headers(sent()[1].headers).get('x-client-ip')).toBe(expected);
  });

  it('aborts after 5000 ms: the signal comes from AbortSignal.timeout(5000) (AC-4)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    reply(ok);

    await register(values, null);

    expect(timeout).toHaveBeenCalledWith(5000);
    expect(sent()[1].signal).toBe(timeout.mock.results[0]?.value);
  });
});

describe('register 201 (AC-4, AC-5)', () => {
  it('returns exactly the four credential fields of a 201 (AC-4)', async () => {
    reply({ ...ok, extra: 'dropped' });

    expect(await register(values, null)).toEqual({ ok: true, data: ok });
  });

  it('answers session_not_established for a 201 with an unreadable body (AC-5)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 201 }));

    expect(await register(values, null)).toEqual(notEstablished);
  });

  it.each(Object.keys(ok))(
    'answers session_not_established when %s is missing (AC-5)',
    async (field) => {
      reply({ ...ok, [field]: undefined });

      expect(await register(values, null)).toEqual(notEstablished);
    },
  );

  it.each(Object.keys(ok))(
    'answers session_not_established when %s is not a string (AC-5)',
    async (field) => {
      reply({ ...ok, [field]: 42 });

      expect(await register(values, null)).toEqual(notEstablished);
    },
  );

  it.each([
    ['null', null],
    ['an array', []],
  ])('answers session_not_established for a 201 with %s as body (AC-5)', async (_name, body) => {
    reply(body);

    expect(await register(values, null)).toEqual(notEstablished);
  });
});

describe('register failures (AC-3, AC-4, AC-6)', () => {
  it('maps 409 email_already_registered to the exact body with fieldErrors.email (AC-3)', async () => {
    reply({ code: 'email_already_registered' }, 409);

    expect(await register(values, null)).toEqual({
      ok: false,
      status: 409,
      error: {
        code: 'email_already_registered',
        fieldErrors: { email: ['email_already_registered'] },
      },
    });
  });

  it('maps a 409 with another code to unexpected (AC-3)', async () => {
    reply({ code: 'something_else' }, 409);

    expect(await register(values, null)).toEqual(unexpected);
  });

  it('passes a 400 validation_failed within the five fields through (AC-4)', async () => {
    reply(
      { code: 'validation_failed', fieldErrors: { passwordConfirmation: ['matches_password'] } },
      400,
    );

    expect(await register(values, null)).toEqual({
      ok: false,
      status: 400,
      error: {
        code: 'validation_failed',
        fieldErrors: { passwordConfirmation: ['matches_password'] },
      },
    });
  });

  it('maps a 400 with an unknown field, or without fieldErrors, to unexpected (AC-4)', async () => {
    reply({ code: 'validation_failed', fieldErrors: { role: ['x'] } }, 400);
    expect(await register(values, null)).toEqual(unexpected);

    reply({ code: 'validation_failed' }, 400);
    expect(await register(values, null)).toEqual(unexpected);
  });

  it('maps a 429 with Retry-After verbatim (AC-6)', async () => {
    reply({ code: 'rate_limited' }, 429, { 'Retry-After': '30' });

    expect(await register(values, null)).toEqual({
      ok: false,
      status: 429,
      error: { code: 'rate_limited' },
      retryAfter: '30',
    });
  });

  it('maps a 429 without Retry-After to no retryAfter (AC-6)', async () => {
    reply({ code: 'rate_limited' }, 429);

    expect(await register(values, null)).toEqual({
      ok: false,
      status: 429,
      error: { code: 'rate_limited' },
    });
  });

  it('maps a 503 and an unknown code to unexpected without a retry (AC-6)', async () => {
    reply({ code: 'x' }, 503);

    expect(await register(values, null)).toEqual(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a network error', new TypeError('network')],
    ['a timeout', new DOMException('timed out', 'TimeoutError')],
  ])('never throws and does not retry for %s (AC-6)', async (_name, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await register(values, null)).toEqual(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
