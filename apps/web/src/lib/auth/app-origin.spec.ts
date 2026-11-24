// @vitest-environment node
import { parseAppOrigin } from './app-origin';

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
