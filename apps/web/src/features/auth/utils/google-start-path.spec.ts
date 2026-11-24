import { googleStartPath } from './google-start-path';

const parse = (path: string) => new URL(path, 'http://internal.invalid');

describe('googleStartPath', () => {
  it('builds the start path with every parameter present (AC-2)', () => {
    const path = googleStartPath({
      from: 'session-expired',
      locale: 'uk',
      timeZone: 'Europe/Kyiv',
      reason: 'replaced',
      returnTo: '/uk/goals',
    });

    const url = parse(path);
    expect(url.pathname).toBe('/api/auth/google/start');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      from: 'session-expired',
      locale: 'uk',
      timeZone: 'Europe/Kyiv',
      reason: 'replaced',
      returnTo: '/uk/goals',
    });
    expect(path.startsWith('/api/auth/google/start?')).toBe(true);
  });

  it('leaves out the absent values (AC-2)', () => {
    const url = parse(googleStartPath({ from: 'login', locale: 'en' }));

    expect([...url.searchParams.keys()].sort()).toEqual(['from', 'locale']);
  });

  it('encodes a returnTo that holds ? and & so it stays one parameter (AC-2)', () => {
    const returnTo = '/en/goals?a=1&b=2#frag';

    const path = googleStartPath({ from: 'session-expired', locale: 'en', returnTo });

    const url = parse(path);
    expect(url.searchParams.get('returnTo')).toBe(returnTo);
    expect([...url.searchParams.keys()].sort()).toEqual(['from', 'locale', 'returnTo']);
    expect(path).not.toContain('returnTo=/en/goals?');
    expect(url.hash).toBe('');
  });
});
