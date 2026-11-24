// @vitest-environment node
import { fakeCookies } from '@/test/fake-cookies';
import { clearSessionCookie, sessionCookieOptions, setSessionCookie } from './session-cookie';

afterEach(() => vi.unstubAllEnvs());

describe('sessionCookieOptions', () => {
  it('is HttpOnly, Secure, SameSite=Lax, Path=/ with the Max-Age and no Domain (AC-1a)', () => {
    const options = sessionCookieOptions(864000);

    expect(options).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 864000,
    });
    expect(options).not.toHaveProperty('domain');
  });

  it.each([['test'], ['development'], ['production']])(
    'stays Secure under NODE_ENV=%s because of the __Host- prefix (AC-1a)',
    (nodeEnv) => {
      vi.stubEnv('NODE_ENV', nodeEnv);

      expect(sessionCookieOptions(1).secure).toBe(true);
    },
  );
});

describe('setSessionCookie', () => {
  it('writes __Host-session with the identifier and the options (AC-1a)', () => {
    const jar = fakeCookies();

    setSessionCookie(jar.store, 'id-value', 60);

    expect(jar.setCalls).toEqual([['__Host-session', 'id-value', sessionCookieOptions(60)]]);
  });
});

describe('clearSessionCookie', () => {
  it('overwrites the cookie with an empty value and Max-Age=0, all attributes kept (AC-3b)', () => {
    const jar = fakeCookies({ '__Host-session': 'x' });

    clearSessionCookie(jar.store);

    expect(jar.setCalls).toEqual([['__Host-session', '', sessionCookieOptions(0)]]);
    expect(jar.setCalls[0]?.[2]).toMatchObject({ maxAge: 0, secure: true, path: '/' });
  });
});
