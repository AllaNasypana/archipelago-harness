// @vitest-environment node
import { confirmPasswordReset, invalidResetLink } from './confirm-password-reset';

const fetchMock = vi.fn<typeof fetch>();
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const dto = { token: 'tok-SECRET_123', password: 'Abcdef1!', passwordConfirmation: 'Abcdef1!' };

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

describe('confirmPasswordReset request (US-01-10-web AC-6)', () => {
  it('sends one anonymous POST with the three fields, no store and a timeout', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');

    await confirmPasswordReset(dto);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = lastCall();
    expect(url).toBe('http://localhost:3001/api/v1/auth/password-reset/confirm');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual(dto);
    expect(init.cache).toBe('no-store');
    expect(timeout).toHaveBeenCalledWith(5000);
    expect(init.signal).toBe(timeout.mock.results[0]?.value);
    const headers = new Headers(init.headers);
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.has('authorization')).toBe(false);
    expect(headers.has('cookie')).toBe(false);
    expect(headers.has('x-client-ip')).toBe(false);
  });
});

describe('confirmPasswordReset answers (US-01-10-web AC-3, AC-6)', () => {
  it('returns ok with null data for a 204', async () => {
    expect(await confirmPasswordReset(dto)).toEqual({ ok: true, data: null });
  });

  it.each([
    ['password only', { password: ['min_length'] }],
    [
      'password and confirmation',
      { password: ['password_policy'], passwordConfirmation: ['matches_password'] },
    ],
  ])('keeps a 400 validation_failed with %s field errors', async (_name, fieldErrors) => {
    reply({ code: 'validation_failed', fieldErrors }, 400);

    expect(await confirmPasswordReset(dto)).toEqual({
      ok: false,
      status: 400,
      error: { code: 'validation_failed', fieldErrors },
    });
  });

  it.each([
    ['alone', { token: ['is_not_empty'] }],
    ['with a password error', { token: ['max_length'], password: ['min_length'] }],
  ])(
    'turns a 400 with a token field error %s into invalidResetLink',
    async (_name, fieldErrors) => {
      reply({ code: 'validation_failed', fieldErrors }, 400);

      const result = await confirmPasswordReset(dto);

      expect(result).toEqual(invalidResetLink);
      expect(result).toEqual({
        ok: false,
        status: 422,
        error: { code: 'password_reset_link_invalid' },
      });
    },
  );

  it.each([['password_reset_link_expired'], ['password_reset_link_invalid']])(
    'passes a 422 %s through',
    async (code) => {
      reply({ code }, 422);

      expect(await confirmPasswordReset(dto)).toEqual({
        ok: false,
        status: 422,
        error: { code },
      });
    },
  );

  it.each([
    ['a 422 with another code', 422, { code: 'something_else' }],
    ['a 429', 429, { code: 'rate_limited' }],
    ['a 500', 500, { code: 'internal_error' }],
    ['a 400 without fieldErrors', 400, { code: 'validation_failed' }],
    ['a 400 with an unknown field', 400, { code: 'validation_failed', fieldErrors: { x: ['a'] } }],
    ['a 401', 401, { code: 'session_invalid' }],
    ['a body without a code', 500, {}],
  ])('returns unexpected for %s', async (_name, status, body) => {
    reply(body, status);

    expect(await confirmPasswordReset(dto)).toMatchObject(unexpected);
  });

  it('returns unexpected for a non-JSON body', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 500 }));

    expect(await confirmPasswordReset(dto)).toMatchObject(unexpected);
  });

  it.each([
    ['a network error', new Error('network')],
    ['a timeout', new DOMException('timed out', 'TimeoutError')],
    ['an abort', new DOMException('aborted', 'AbortError')],
  ])('returns unexpected, never throws and never retries on %s', async (_name, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await confirmPasswordReset(dto)).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('confirmPasswordReset logging (US-01-10-web AC-6)', () => {
  it.each([
    ['a 204', () => undefined],
    [
      'a 400',
      () => reply({ code: 'validation_failed', fieldErrors: { password: ['min_length'] } }, 400),
    ],
    ['a 422', () => reply({ code: 'password_reset_link_expired' }, 422)],
    ['a 500', () => reply({ code: 'x' }, 500)],
    ['a rejection', () => fetchMock.mockRejectedValue(new Error('boom'))],
  ])('logs nothing for %s', async (_name, arrange) => {
    arrange();

    await confirmPasswordReset(dto);

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
