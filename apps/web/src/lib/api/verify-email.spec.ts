// @vitest-environment node
import { invalidLink, verifyEmail } from './verify-email';

const TOKEN = 'tok-SECRET_123';
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'log');
  vi.spyOn(console, 'info');
  vi.spyOn(console, 'warn');
  vi.spyOn(console, 'error');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const reply = (body: unknown, status: number) =>
  fetchMock.mockResolvedValue(
    new Response(status === 204 ? null : JSON.stringify(body), { status }),
  );
const sent = () => fetchMock.mock.calls[0] as [string, RequestInit];
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };
const invalid = { ok: false, status: 422, error: { code: 'verification_link_invalid' } };

describe('verifyEmail request (AC-3)', () => {
  it('posts once to the api verify-email URL with a JSON body of the token only (AC-3)', async () => {
    reply(null, 204);

    await verifyEmail(TOKEN);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = sent();
    expect(url).toBe('http://localhost:3001/api/v1/auth/verify-email');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual({ token: TOKEN });
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
  });

  it('sends no Authorization, cookie or X-Client-Ip header (AC-3, AC-7)', async () => {
    reply(null, 204);

    await verifyEmail(TOKEN);

    const headers = new Headers(sent()[1].headers);
    expect(headers.has('authorization')).toBe(false);
    expect(headers.has('cookie')).toBe(false);
    expect(headers.has('x-client-ip')).toBe(false);
  });

  it('sends the token unchanged, without trimming (AC-3)', async () => {
    reply(null, 204);

    await verifyEmail(' tok ');

    expect(JSON.parse(sent()[1].body as string)).toEqual({ token: ' tok ' });
  });

  it('uses no-store and aborts after 5000 ms (AC-3)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    reply(null, 204);

    await verifyEmail(TOKEN);

    expect(sent()[1].cache).toBe('no-store');
    expect(timeout).toHaveBeenCalledWith(5000);
    expect(sent()[1].signal).toBe(timeout.mock.results[0]?.value);
  });
});

describe('verifyEmail mapping (AC-4, AC-5, AC-6)', () => {
  it('maps 204 to ok with null data (AC-4)', async () => {
    reply(null, 204);

    expect(await verifyEmail(TOKEN)).toEqual({ ok: true, data: null });
  });

  it.each(['verification_link_expired', 'verification_link_invalid'])(
    'passes 422 %s through (AC-5)',
    async (code) => {
      reply({ code }, 422);

      expect(await verifyEmail(TOKEN)).toEqual({ ok: false, status: 422, error: { code } });
    },
  );

  it.each([
    ['fieldErrors.token', { token: ['max_length'] }],
    ['other fieldErrors', { other: ['x'] }],
    ['no fieldErrors', undefined],
  ])('maps 400 validation_failed with %s to 422 invalid (C7, AC-5)', async (_name, fieldErrors) => {
    reply({ code: 'validation_failed', ...(fieldErrors && { fieldErrors }) }, 400);

    expect(await verifyEmail(TOKEN)).toEqual(invalid);
  });

  it.each([
    ['400 with another code', 400, { code: 'something' }],
    ['422 with an unknown code', 422, { code: 'x' }],
    ['401', 401, { code: 'session_invalid' }],
    ['500', 500, { code: 'internal' }],
    ['503', 503, { code: 'x' }],
  ])('maps %s to unexpected (AC-6)', async (_name, status, body) => {
    reply(body, status);

    expect(await verifyEmail(TOKEN)).toEqual(unexpected);
  });

  it('maps an unreadable 400 body to unexpected (AC-6)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 400 }));

    expect(await verifyEmail(TOKEN)).toEqual(unexpected);
  });

  it.each([
    ['a network error', new TypeError('network')],
    ['a timeout', new DOMException('timed out', 'TimeoutError')],
    ['an abort', new DOMException('aborted', 'AbortError')],
  ])('never throws and does not retry for %s (AC-6)', async (_name, error) => {
    fetchMock.mockRejectedValue(error);

    expect(await verifyEmail(TOKEN)).toEqual(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('exports invalidLink as 422 verification_link_invalid (C7)', () => {
    expect(invalidLink).toEqual(invalid);
  });
});

describe('verifyEmail privacy (AC-7)', () => {
  it.each([
    ['204', () => reply(null, 204)],
    ['a 422', () => reply({ code: 'verification_link_invalid' }, 422)],
    ['a 500', () => reply({ code: 'x' }, 500)],
    ['a rejection', () => fetchMock.mockRejectedValue(new Error(`failed ${TOKEN}`))],
  ])('logs nothing and returns no token for %s (AC-7)', async (_name, arrange) => {
    arrange();

    const result = await verifyEmail(TOKEN);

    expect(JSON.stringify(result)).not.toContain(TOKEN);
    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
