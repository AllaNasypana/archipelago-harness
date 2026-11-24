// @vitest-environment node
import { signOut } from './sign-out';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv('API_BASE_URL', 'http://localhost:3001');
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('signOut', () => {
  it('posts once with only the refresh token, no Authorization, no client ip, with a signal (AC-2)', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(signOut('THE-REFRESH')).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3001/api/v1/auth/sign-out');
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ refreshToken: 'THE-REFRESH' }));
    expect(init.cache).toBe('no-store');
    expect(init.signal).toBeInstanceOf(AbortSignal);
    const headers = new Headers(init.headers);
    expect(headers.get('content-type')).toBe('application/json');
    expect(headers.has('authorization')).toBe(false);
    expect(headers.has('x-client-ip')).toBe(false);
    expect(headers.has('cookie')).toBe(false);
  });

  it.each([
    ['a network error', () => fetchMock.mockRejectedValue(new TypeError('fetch failed'))],
    ['an abort', () => fetchMock.mockRejectedValue(new DOMException('timeout', 'TimeoutError'))],
    ['a 500', () => fetchMock.mockResolvedValue(new Response('{}', { status: 500 }))],
    [
      'a 400',
      () =>
        fetchMock.mockResolvedValue(
          new Response(JSON.stringify({ code: 'validation_failed' }), { status: 400 }),
        ),
    ],
  ])('resolves without throwing and never retries after %s (AC-4)', async (_name, arrange) => {
    arrange();

    await expect(signOut('THE-REFRESH')).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
