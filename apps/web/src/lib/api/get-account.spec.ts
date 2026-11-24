// @vitest-environment node
import { getAccount } from './get-account';
import { getLiveAccessToken } from './live-access-token';

vi.mock('./live-access-token', () => ({ getLiveAccessToken: vi.fn() }));

const liveToken = vi.mocked(getLiveAccessToken);
const fetchMock = vi.fn<typeof fetch>();
const account = { fullName: 'Олена Петренко', email: 'o@example.com', emailVerified: true };

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  liveToken.mockReset().mockResolvedValue({ ok: true, data: 'ACCESS' });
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
  it.each([
    ['session_missing', 'session_missing'],
    ['session_expired', 'session_expired'],
    ['session_invalid', 'session_invalid'],
    ['unexpected', 'unexpected'],
  ])(
    'passes a %s token failure through without calling the api (AC-1, AC-5)',
    async (_name, code) => {
      const failure = {
        ok: false as const,
        status: code === 'unexpected' ? 500 : 401,
        error: { code },
      };
      liveToken.mockResolvedValue(failure);

      expect(await getAccount()).toEqual(failure);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('sends the Bearer token of the one live-token call after a renewal (AC-1)', async () => {
    liveToken.mockResolvedValue({ ok: true, data: 'NEW-ACCESS' });
    reply(account);

    await getAccount();

    expect(liveToken).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(new Headers(init.headers).get('authorization')).toBe('Bearer NEW-ACCESS');
  });

  it('aborts after 5000 ms: the fetch signal comes from AbortSignal.timeout(5000) (AC-3)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    reply(account);

    await getAccount();

    expect(timeout).toHaveBeenCalledWith(5000);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.signal).toBe(timeout.mock.results[0]?.value);
  });

  it('returns unexpected for a TimeoutError (AC-3)', async () => {
    fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError'));

    expect(await getAccount()).toMatchObject(unexpected);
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

  it('returns exactly fullName, email and emailVerified from a 200 and drops extra fields (AC-1)', async () => {
    reply({ ...account, userId: 'u-1', extra: 'dropped' });

    expect(await getAccount()).toEqual({
      ok: true,
      data: { fullName: 'Олена Петренко', email: 'o@example.com', emailVerified: true },
    });
  });

  it('returns emailVerified false as is (US-01-06-web AC-5)', async () => {
    reply({ ...account, emailVerified: false });

    expect(await getAccount()).toEqual({
      ok: true,
      data: { fullName: 'Олена Петренко', email: 'o@example.com', emailVerified: false },
    });
  });

  it.each([
    ['is missing', undefined],
    ['is null', null],
    ['is a number', 42],
    ['is an object', { address: 'o@example.com' }],
  ])('returns unexpected for a 200 whose email %s (AC-1)', async (_name, value) => {
    reply({ fullName: 'Олена Петренко', email: value, emailVerified: true });

    expect(await getAccount()).toMatchObject(unexpected);
  });

  it.each([
    ['is missing', undefined],
    ['is null', null],
    ['is a string', 'true'],
    ['is a number', 1],
  ])(
    'returns unexpected for a 200 whose emailVerified %s (US-01-06-web AC-4)',
    async (_name, value) => {
      reply({ fullName: 'Олена Петренко', email: 'o@example.com', emailVerified: value });

      expect(await getAccount()).toMatchObject(unexpected);
    },
  );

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

  it.each(['session_invalid', 'session_expired'])(
    'maps a 401 %s after a renewal and makes no second refresh or retry (AC-2)',
    async (code) => {
      reply({ code }, 401);

      expect(await getAccount()).toEqual({ ok: false, status: 401, error: { code } });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(liveToken).toHaveBeenCalledTimes(1);
    },
  );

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
