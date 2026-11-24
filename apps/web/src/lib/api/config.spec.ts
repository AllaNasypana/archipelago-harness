// @vitest-environment node
import { parseApiBaseUrl } from './config';

describe('parseApiBaseUrl', () => {
  it.each([['http://localhost:3001'], ['https://api.example.com']])(
    'accepts %s (AC-2)',
    (origin) => {
      expect(parseApiBaseUrl({ API_BASE_URL: origin })).toBe(origin);
    },
  );

  it.each([
    ['a missing value', undefined],
    ['an empty string', ''],
    ['an ftp scheme', 'ftp://x'],
    ['a trailing slash', 'http://localhost:3001/'],
    ['a path', 'http://localhost:3001/api'],
    ['a non-URL', 'not a url'],
  ])('rejects %s, naming API_BASE_URL and never the value (AC-2)', (_name, value) => {
    let message = '';
    try {
      parseApiBaseUrl({ API_BASE_URL: value });
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).toMatch(/API_BASE_URL/);
    if (value) expect(message).not.toContain(value);
  });
});
