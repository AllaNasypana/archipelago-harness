// @vitest-environment node
import { refreshSession } from './refresh-session';

const ok = {
  accessToken: 'NEW-ACCESS',
  accessTokenExpiresAt: '2026-11-15T10:15:00.000Z',
  refreshToken: 'NEW-REFRESH',
  sessionExpiresAt: '2026-12-15T10:00:00.000Z',
};
const fetchMock = vi.fn<typeof fetch>();
const unexpected = { ok: false, status: 500, error: { code: 'unexpected' } };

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

describe('refreshSession', () => {
  it('posts once with only the refresh token, no store, no client ip, with a signal (AC-1)', async () => {
    reply(ok);

    await refreshSession('OLD-REFRESH');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/auth/refresh');
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ refreshToken: 'OLD-REFRESH' }));
    expect(init.cache).toBe('no-store');
    expect(init.signal).toBeInstanceOf(AbortSignal);
    const headers = new Headers(init.headers);
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.has('x-client-ip')).toBe(false);
    expect(headers.has('authorization')).toBe(false);
    expect(headers.has('cookie')).toBe(false);
  });

  it('maps a 200 to the three renewed credentials with a Date expiry (AC-1)', async () => {
    reply(ok);

    expect(await refreshSession('OLD-REFRESH')).toEqual({
      ok: true,
      data: {
        accessToken: 'NEW-ACCESS',
        refreshToken: 'NEW-REFRESH',
        accessTokenExpiresAt: new Date('2026-11-15T10:15:00.000Z'),
      },
    });
  });

  it.each(['session_invalid', 'session_expired'])(
    'returns the 401 %s failure as it is (AC-2)',
    async (code) => {
      reply({ code }, 401);

      expect(await refreshSession('R')).toEqual({ ok: false, status: 401, error: { code } });
    },
  );

  it('aborts after 5000 ms: the timeout signal is built from 5000 (AC-3)', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    reply(ok);

    await refreshSession('R');

    expect(timeout).toHaveBeenCalledWith(5000);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.signal).toBe(timeout.mock.results[0]?.value);
  });

  it.each([
    ['a 400 validation_failed', () => reply({ code: 'validation_failed', fieldErrors: {} }, 400)],
    ['a 500', () => reply({ code: 'internal' }, 500)],
    ['a 503 without a body', () => fetchMock.mockResolvedValue(new Response('', { status: 503 }))],
    ['a 200 with a bad body', () => reply({ accessToken: 'A' })],
    ['a 200 with a non-string field', () => reply({ ...ok, refreshToken: 7 })],
    [
      'an unparsable accessTokenExpiresAt (AC-7)',
      () => reply({ ...ok, accessTokenExpiresAt: 'x' }),
    ],
    ['a network error', () => fetchMock.mockRejectedValue(new Error('network'))],
    [
      'a TimeoutError',
      () => fetchMock.mockRejectedValue(new DOMException('timed out', 'TimeoutError')),
    ],
  ])('returns unexpected for %s and never throws (AC-3)', async (_name, arrange) => {
    arrange();

    expect(await refreshSession('R')).toEqual(unexpected);
  });
});
