// @vitest-environment node
import { requestPasswordReset } from './request-password-reset';

const fetchMock = vi.fn<typeof fetch>();
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const dto = { email: 'a@b.c', locale: 'uk' } as const;

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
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

describe('requestPasswordReset (AC-7)', () => {
  it('sends one anonymous POST with a JSON { email, locale } body, no store and a timeout', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');

    await requestPasswordReset(dto, null);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = lastCall();
    expect(url).toBe('http://localhost:3001/api/v1/auth/password-reset');
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ email: 'a@b.c', locale: 'uk' }));
    expect(init.cache).toBe('no-store');
    expect(timeout).toHaveBeenCalledWith(5000);
    expect(init.signal).toBe(timeout.mock.results[0]?.value);
    const headers = new Headers(init.headers);
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.has('authorization')).toBe(false);
    expect(headers.has('cookie')).toBe(false);
  });

  it('forwards X-Client-Ip when given and omits the header for null', async () => {
    await requestPasswordReset(dto, '203.0.113.9');
    expect(new Headers(lastCall()[1].headers).get('x-client-ip')).toBe('203.0.113.9');

    fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
    await requestPasswordReset(dto, null);
    expect(new Headers(lastCall()[1].headers).has('x-client-ip')).toBe(false);
  });

  it('returns ok with null data for a 204', async () => {
    expect(await requestPasswordReset(dto, null)).toEqual({ ok: true, data: null });
  });

  it('maps a 400 validation_failed with email fieldErrors', async () => {
    reply({ code: 'validation_failed', fieldErrors: { email: ['is_email'] } }, 400);

    expect(await requestPasswordReset(dto, null)).toEqual({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors: { email: ['is_email'] } },
    });
  });

  it('maps a 429 rate_limited and keeps Retry-After verbatim', async () => {
    reply({ code: 'rate_limited' }, 429, { 'Retry-After': '42' });

    expect(await requestPasswordReset(dto, null)).toEqual({
      ok: false,
      status: 429,
      error: { code: 'rate_limited' },
      retryAfter: '42',
    });
  });

  it.each([
    ['500 internal_error', 500, { code: 'internal_error' }],
    ['a 400 with an unknown field', 400, { code: 'validation_failed', fieldErrors: { x: ['a'] } }],
    ['a 401', 401, { code: 'session_invalid' }],
    ['a body without a code', 500, {}],
  ])('returns unexpected for %s', async (_name, status, body) => {
    reply(body, status);

    expect(await requestPasswordReset(dto, null)).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON body', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 500 }));

    expect(await requestPasswordReset(dto, null)).toMatchObject(unexpected);
  });

  it.each([
    ['a network error', new Error('network')],
    ['an abort', new DOMException('timed out', 'TimeoutError')],
  ])('returns unexpected, never throws and never retries on %s', async (_name, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await requestPasswordReset(dto, null)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 204', () => undefined],
    ['a 429', () => reply({ code: 'rate_limited' }, 429, { 'Retry-After': '3' })],
    ['a 500', () => reply({ code: 'x' }, 500)],
    ['a rejection', () => fetchMock.mockRejectedValue(new Error('boom'))],
  ])('logs nothing for %s', async (_name, arrange) => {
    arrange();

    await requestPasswordReset(dto, '203.0.113.9');

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
