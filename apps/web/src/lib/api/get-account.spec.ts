// @vitest-environment node
import { getSessionCredentials } from '@/lib/auth/session';
import { getAccount } from './get-account';

vi.mock('@/lib/auth/session', () => ({ getSessionCredentials: vi.fn() }));

const credentials = vi.mocked(getSessionCredentials);
const fetchMock = vi.fn<typeof fetch>();
const account = { fullName: 'Олена Петренко', email: 'o@example.com', emailVerified: true };

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  credentials.mockReset().mockResolvedValue({ accessToken: 'ACCESS', refreshToken: 'REFRESH' });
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

const reply = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };

describe('getAccount', () => {
  it('returns session_invalid without calling the api when there are no credentials (AC-6)', async () => {
    credentials.mockResolvedValue(null);

    expect(await getAccount()).toEqual({
      ok: false,
      status: 401,
      error: { code: 'session_invalid' },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends one GET with the Bearer access token, no store, no client ip, no cookie, no body (AC-6)', async () => {
    reply(account);

    await getAccount();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/account');
    expect(init.method).toBe('GET');
    expect(init.cache).toBe('no-store');
    expect(init.body).toBeUndefined();
    const headers = new Headers(init.headers);
    expect(headers.get('authorization')).toBe('Bearer ACCESS');
    expect(headers.has('x-client-ip')).toBe(false);
    expect(headers.has('cookie')).toBe(false);
  });

  it('never sends the refresh token (AC-6)', async () => {
    reply(account);

    await getAccount();

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.stringify([...new Headers(init.headers).entries()])).not.toContain('REFRESH');
  });

  it('returns only fullName from a 200 (AC-1)', async () => {
    reply(account);

    expect(await getAccount()).toEqual({ ok: true, data: { fullName: 'Олена Петренко' } });
  });

  it.each([
    ['is missing', {}],
    ['is null', { fullName: null }],
    ['is a number', { fullName: 42 }],
    ['is an object', { fullName: { first: 'A' } }],
  ])('returns unexpected for a 200 whose fullName %s (AC-7)', async (_name, body) => {
    reply(body);

    expect(await getAccount()).toMatchObject(unexpected);
  });

  it('returns unexpected for a 200 with a non-JSON body (AC-7)', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));

    expect(await getAccount()).toMatchObject(unexpected);
  });

  it('maps a 401 session_invalid (AC-6)', async () => {
    reply({ code: 'session_invalid' }, 401);

    expect(await getAccount()).toEqual({
      ok: false,
      status: 401,
      error: { code: 'session_invalid' },
    });
  });

  it.each([
    ['401 invalid_credentials', 401, { code: 'invalid_credentials' }],
    ['401 without a code', 401, {}],
    ['403', 403, { code: 'forbidden' }],
    ['404', 404, { code: 'not_found' }],
    ['500', 500, { code: 'internal' }],
    ['503 session_invalid', 503, { code: 'session_invalid' }],
  ])('returns unexpected for %s (AC-7)', async (_name, status, body) => {
    reply(body, status);

    expect(await getAccount()).toMatchObject(unexpected);
  });

  it('returns unexpected, does not throw and does not retry when fetch rejects (AC-7)', async () => {
    fetchMock.mockRejectedValue(new Error('network'));

    expect(await getAccount()).toMatchObject(unexpected);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not retry after a 500 (AC-7)', async () => {
    reply({ code: 'internal' }, 500);

    await getAccount();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a 200', () => reply(account)],
    ['a 401 session_invalid', () => reply({ code: 'session_invalid' }, 401)],
    ['a 500', () => reply({ code: 'x' }, 500)],
    ['a rejection', () => fetchMock.mockRejectedValue(new Error('boom'))],
  ])('logs nothing for %s (AC-7)', async (_name, arrange) => {
    arrange();

    await getAccount();

    for (const method of ['log', 'info', 'warn', 'error'] as const) {
      expect(console[method]).not.toHaveBeenCalled();
    }
  });
});
