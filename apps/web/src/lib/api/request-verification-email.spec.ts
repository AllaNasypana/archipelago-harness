// @vitest-environment node
import { getLiveAccessToken } from './live-access-token';
import { requestVerificationEmail } from './request-verification-email';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  liveToken.mockReset().mockResolvedValue({ ok: true, data: 'ACCESS' });
  fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', fetchMock);
  for (const method of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, method);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const reply = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status, headers }));
const lastCall = () => fetchMock.mock.calls[0] as [string, RequestInit];

describe('requestVerificationEmail', () => {
  it.each([
    ['session_missing', 401],
    ['session_expired', 401],
    ['unexpected', 500],
  ])('returns a %s token failure as is without calling the api (AC-6)', async (code, status) => {
    const failure = { ok: false as const, status, error: { code } };
    liveToken.mockResolvedValue(failure);

    expect(await requestVerificationEmail('en', null)).toEqual(failure);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends one POST with the Bearer token, JSON headers, a { locale } body, no store and a timeout (AC-6)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');

    await requestVerificationEmail('uk', null);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = lastCall();
    expect(url).toBe('http://localhost:3001/api/v1/account/verification-email');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"locale":"uk"}');
    expect(init.cache).toBe('no-store');
    expect(timeout).toHaveBeenCalledWith(5000);
    expect(init.signal).toBe(timeout.mock.results[0]?.value);
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer ACCESS');
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.has('cookie')).toBe(false);
  });

  it('forwards X-Client-Ip when given and omits the header for null (AC-6)', async () => {
    await requestVerificationEmail('en', '203.0.113.9');
    expect(new Headers(lastCall()[1].headers).get('x-client-ip')).toBe('203.0.113.9');

    fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
    await requestVerificationEmail('en', null);
    expect(new Headers(lastCall()[1].headers).has('x-client-ip')).toBe(false);
  });

  it('uses the one live-token call for the Bearer value after a renewal (AC-6)', async () => {
    liveToken.mockResolvedValue({ ok: true, data: 'NEW-ACCESS' });

    await requestVerificationEmail('en', null);

    expect(liveToken).toHaveBeenCalledTimes(1);
    expect(new Headers(lastCall()[1].headers).get('authorization')).toBe('Bearer NEW-ACCESS');
  });

  it('returns ok with null data for a 204 (AC-6)', async () => {
    expect(await requestVerificationEmail('en', null)).toEqual({ ok: true, data: null });
  });

  it('maps a 409 email_already_verified (AC-2, AC-6)', async () => {
    reply({ code: 'email_already_verified' }, 409);

    expect(await requestVerificationEmail('en', null)).toEqual({
      ok: false,
      status: 409,
      error: { code: 'email_already_verified' },
    });
  });

  it('maps a 429 rate_limited and keeps Retry-After verbatim (AC-3, AC-6)', async () => {
    reply({ code: 'rate_limited' }, 429, { 'Retry-After': '42' });

    expect(await requestVerificationEmail('en', null)).toEqual({
      ok: false,
      status: 429,
      error: { code: 'rate_limited' },
      retryAfter: '42',
    });
  });

  it.each(['session_invalid', 'session_expired'])(
    'passes a 401 %s through (AC-6)',
    async (code) => {
      reply({ code }, 401);

      expect(await requestVerificationEmail('en', null)).toEqual({
        ok: false,
        status: 401,
        error: { code },
      });
    },
  );

  it.each([
    ['400 validation_failed', 400, { code: 'validation_failed', fieldErrors: {} }],
    ['409 with another code', 409, { code: 'other' }],
    ['401 with another code', 401, { code: 'invalid_credentials' }],
    ['404', 404, { code: 'not_found' }],
    ['500', 500, { code: 'internal' }],
    ['a body without a code', 500, {}],
  ])('returns unexpected for %s (AC-6)', async (_name, status, body) => {
    reply(body, status);

    expect(await requestVerificationEmail('en', null)).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON body (AC-6)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 500 }));

    expect(await requestVerificationEmail('en', null)).toMatchObject(unexpected);
  });

  it.each([
    ['a network error', new Error('network')],
    ['a TimeoutError', new DOMException('timed out', 'TimeoutError')],
  ])('returns unexpected, never throws and never retries on %s (AC-6)', async (_name, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await requestVerificationEmail('en', null)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 204', () => undefined],
    ['a 409', () => reply({ code: 'email_already_verified' }, 409)],
    ['a 500', () => reply({ code: 'x' }, 500)],
    ['a rejection', () => fetchMock.mockRejectedValue(new Error('boom'))],
  ])('logs nothing for %s (AC-6)', async (_name, arrange) => {
    arrange();

    await requestVerificationEmail('en', '203.0.113.9');

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
