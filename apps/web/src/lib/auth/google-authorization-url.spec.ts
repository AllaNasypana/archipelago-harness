// @vitest-environment node
import { googleAuthorizationUrl } from './google-authorization-url';

const config = {
  clientId: 'client-123.apps.googleusercontent.com',
  redirectUri: 'http://localhost:3000/api/auth/google/callback',
};
const secrets = {
  state: 'S'.repeat(43),
  nonce: 'N'.repeat(43),
  codeVerifier: 'V'.repeat(43),
  codeChallenge: 'C'.repeat(43),
};

const url = () => new URL(String(googleAuthorizationUrl(config, secrets)));

describe('googleAuthorizationUrl', () => {
  it('points at the Google authorization endpoint (AC-2)', () => {
    const { origin, pathname } = url();

    expect(origin + pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
  });

  it('takes client_id and redirect_uri from the config (AC-2)', () => {
    const { searchParams } = url();

    expect(searchParams.get('client_id')).toBe(config.clientId);
    expect(searchParams.get('redirect_uri')).toBe(config.redirectUri);
  });

  it('asks for the code flow with PKCE S256, the account chooser and the OIDC scopes (AC-2)', () => {
    const { searchParams } = url();

    expect(searchParams.get('response_type')).toBe('code');
    expect(searchParams.get('scope')).toBe('openid email profile');
    expect(searchParams.get('prompt')).toBe('select_account');
    expect(searchParams.get('code_challenge_method')).toBe('S256');
  });

  it('carries state, nonce and code_challenge from the secrets (AC-2)', () => {
    const { searchParams } = url();

    expect(searchParams.get('state')).toBe(secrets.state);
    expect(searchParams.get('nonce')).toBe(secrets.nonce);
    expect(searchParams.get('code_challenge')).toBe(secrets.codeChallenge);
  });

  it('never carries the code verifier and has no other parameter (AC-2, AC-6)', () => {
    const { searchParams } = url();

    expect(String(googleAuthorizationUrl(config, secrets))).not.toContain(secrets.codeVerifier);
    expect([...searchParams.keys()].sort()).toEqual(
      [
        'client_id',
        'code_challenge',
        'code_challenge_method',
        'nonce',
        'prompt',
        'redirect_uri',
        'response_type',
        'scope',
        'state',
      ].sort(),
    );
  });
});
