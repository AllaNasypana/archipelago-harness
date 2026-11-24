// @vitest-environment node
import { signIn } from './sign-in';

const ok = {
  accessToken: 'ACCESS',
  accessTokenExpiresAt: '2026-11-14T12:15:00.000Z',
  refreshToken: 'REFRESH',
  sessionExpiresAt: '2026-12-14T12:00:00.000Z',
};
const values = { email: 'a@b.c', password: ' p ' };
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

const reply = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));

describe('signIn', () => {
  it('posts once to the api with a JSON body of email and password only (AC-2)', async () => {
    reply(ok);

    await signIn(values, '203.0.113.7');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/auth/sign-in');
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ email: 'a@b.c', password: ' p ' }));
    const headers = new Headers(init.headers);
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.get('x-client-ip')).toBe('203.0.113.7');
    expect(headers.has('cookie')).toBe(false);
    expect(headers.has('authorization')).toBe(false);
  });

  it('omits X-Client-Ip when the client ip is null (AC-7b)', async () => {
    reply(ok);

    await signIn(values, null);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new Headers(init.headers).has('x-client-ip')).toBe(false);
  });

  it('returns ok with exactly the four fields of a 200 (AC-2)', async () => {
    reply({ ...ok, extra: 'dropped' });

    expect(await signIn(values, null)).toEqual({ ok: true, data: ok });
  });

  it.each(Object.keys(ok))('returns unexpected when %s is missing (AC-6)', async (field) => {
    reply({ ...ok, [field]: undefined });

    expect(await signIn(values, null)).toMatchObject({
      ok: false,
      status: 500,
      error: { code: 'unexpected' },
    });
  });

  it.each(Object.keys(ok))('returns unexpected when %s is not a string (AC-6)', async (field) => {
    reply({ ...ok, [field]: 42 });

    expect(await signIn(values, null)).toMatchObject({
      ok: false,
      status: 500,
      error: { code: 'unexpected' },
    });
  });

  it('maps a 401 invalid_credentials (AC-3)', async () => {
    reply({ code: 'invalid_credentials' }, 401);

    expect(await signIn(values, null)).toMatchObject({
      ok: false,
      status: 401,
      error: { code: 'invalid_credentials' },
    });
  });

  it('never throws and does not retry when fetch rejects (AC-6)', async () => {
    fetchMock.mockRejectedValue(new Error('network'));

    expect(await signIn(values, null)).toMatchObject({
      ok: false,
      status: 500,
      error: { code: 'unexpected' },
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('returns unexpected for a non-JSON 200 (AC-6)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await signIn(values, null)).toMatchObject({
      ok: false,
      status: 500,
      error: { code: 'unexpected' },
    });
  });

  it('aborts after 5000 ms: the fetch signal comes from AbortSignal.timeout(5000) (AC-3)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    reply(ok);

    await signIn(values, null);

    expect(timeout).toHaveBeenCalledWith(5000);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.signal).toBe(timeout.mock.results[0]?.value);
  });

  it('returns unexpected for a TimeoutError (AC-3)', async () => {
    fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'));

    expect(await signIn(values, null)).toMatchObject({
      ok: false,
      status: 500,
      error: { code: 'unexpected' },
    });
  });

  it('does not retry after a failure status (AC-2)', async () => {
    reply({ code: 'x' }, 503);

    await signIn(values, null);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
