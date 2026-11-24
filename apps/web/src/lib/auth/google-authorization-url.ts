import 'server-only';
import type { GoogleConfig } from './google-config';
import type { GoogleFlowSecrets } from './google-flow-secrets';

const GOOGLE_AUTHORIZATION_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';

export function googleAuthorizationUrl(
  { clientId, redirectUri }: GoogleConfig,
  { state, nonce, codeChallenge }: GoogleFlowSecrets,
): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    nonce,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  return `${GOOGLE_AUTHORIZATION_ENDPOINT}?${params}`;
}
