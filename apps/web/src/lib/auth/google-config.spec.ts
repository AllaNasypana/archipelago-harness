// @vitest-environment node
import { parseGoogleConfig } from './google-config';

const CLIENT_ID = 'client-123.apps.googleusercontent.com';
const REDIRECT = 'http://localhost:3000/api/auth/google/callback';

function messageOf(env: Record<string, string | undefined>): string {
  try {
    parseGoogleConfig(env);
  } catch (error) {
    return (error as Error).message;
  }
  return '';
}

describe('parseGoogleConfig', () => {
  it.each([
    ['http://localhost:3000/api/auth/google/callback'],
    ['https://app.example.com/api/auth/google/callback'],
  ])('accepts a client id and the redirect URI %s (AC-2)', (redirectUri) => {
    expect(
      parseGoogleConfig({ GOOGLE_CLIENT_ID: CLIENT_ID, GOOGLE_REDIRECT_URI: redirectUri }),
    ).toEqual({ clientId: CLIENT_ID, redirectUri });
  });

  it.each([
    ['a missing client id', undefined],
    ['an empty client id', ''],
  ])('rejects %s and names GOOGLE_CLIENT_ID (AC-2)', (_name, clientId) => {
    const message = messageOf({ GOOGLE_CLIENT_ID: clientId, GOOGLE_REDIRECT_URI: REDIRECT });

    expect(message).toMatch(/GOOGLE_CLIENT_ID/);
    expect(message).not.toContain(REDIRECT);
  });

  it.each([
    ['a missing value', undefined],
    ['an empty string', ''],
    ['a relative path', '/api/auth/google/callback'],
    ['an ftp scheme', 'ftp://example.com/api/auth/google/callback'],
    ['no scheme', 'localhost:3000/api/auth/google/callback'],
    ['a non-URL', 'not a url'],
  ])(
    'rejects %s as the redirect URI, naming GOOGLE_REDIRECT_URI and never the values (AC-2)',
    (_name, value) => {
      const message = messageOf({ GOOGLE_CLIENT_ID: CLIENT_ID, GOOGLE_REDIRECT_URI: value });

      expect(message).toMatch(/GOOGLE_REDIRECT_URI/);
      expect(message).not.toContain(CLIENT_ID);
      if (value) expect(message).not.toContain(value);
    },
  );
});
