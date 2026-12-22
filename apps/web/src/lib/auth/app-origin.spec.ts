// @vitest-environment node
import { appUrl, parseAppOrigin } from './app-origin';

describe('parseAppOrigin', () => {
  it.each([['http://localhost:3000'], ['https://app.example.com']])(
    'accepts %s (AC-4)',
    (origin) => {
      expect(parseAppOrigin({ APP_ORIGIN: origin })).toBe(origin);
    },
  );

  it.each([
    ['a missing value', undefined],
    ['an empty string', ''],
    ['no scheme', 'localhost:3000'],
    ['an ftp scheme', 'ftp://x'],
    ['a trailing slash', 'http://localhost:3000/'],
    ['a path', 'http://localhost:3000/path'],
    ['a query', 'http://localhost:3000?q=1'],
    ['a non-URL', 'not a url'],
  ])('rejects %s, naming APP_ORIGIN and never the value (AC-4)', (_name, value) => {
    let message = '';
    try {
      parseAppOrigin({ APP_ORIGIN: value });
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).toMatch(/APP_ORIGIN/);
    if (value) expect(message).not.toContain(value);
  });
});

describe('appUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('builds the URL on APP_ORIGIN and keeps the path and query (AC-5)', () => {
    vi.stubEnv('APP_ORIGIN', 'https://app.example.test');

    const url = appUrl('/en/login?google-error=failed');

    expect(url.origin).toBe('https://app.example.test');
    expect(url.pathname).toBe('/en/login');
    expect(url.search).toBe('?google-error=failed');
  });

  it('reads APP_ORIGIN on every call (AC-5)', () => {
    vi.stubEnv('APP_ORIGIN', 'https://a.example.test');
    expect(appUrl('/en/login').origin).toBe('https://a.example.test');

    vi.stubEnv('APP_ORIGIN', 'https://b.example.test');
    expect(appUrl('/en/login').origin).toBe('https://b.example.test');
  });

  it('throws naming APP_ORIGIN when it is missing, with no fallback (AC-5)', () => {
    vi.stubEnv('APP_ORIGIN', '');

    expect(() => appUrl('/en/login')).toThrow(/APP_ORIGIN/);
  });
});
