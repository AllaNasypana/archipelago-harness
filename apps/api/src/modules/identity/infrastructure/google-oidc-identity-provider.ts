import {
  createRemoteJWKSet,
  jwtVerify,
  type JWTPayload,
  type JWTVerifyGetKey,
} from 'jose';
import type { Clock } from '../../../common/clock.js';
import { GoogleIdentityProvider } from '../application/google-identity-provider.js';
import { GoogleSignInFailedError } from '../domain/errors.js';
import type { GoogleIdTokenClaims } from '../domain/google-claims.js';

export interface GoogleOidcConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

type FetchFn = typeof fetch;

export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
export const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
const GOOGLE_ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
const GOOGLE_TIMEOUT_MS = 2000;

export function createGoogleJwks(): JWTVerifyGetKey {
  return createRemoteJWKSet(new URL(GOOGLE_JWKS_URL), {
    timeoutDuration: GOOGLE_TIMEOUT_MS,
  });
}

/**
 * Google's code exchange and ID-token verification (ADR-002 §3). Failures carry only a reason:
 * neither Google's nor `jose`'s message is ever forwarded (AC-6).
 */
export class GoogleOidcIdentityProvider extends GoogleIdentityProvider {
  constructor(
    private readonly config: GoogleOidcConfig,
    private readonly clock: Clock,
    private readonly fetchFn: FetchFn,
    private readonly getKey: JWTVerifyGetKey,
  ) {
    super();
  }

  async authenticate({
    code,
    codeVerifier,
  }: {
    code: string;
    codeVerifier: string;
  }): Promise<GoogleIdTokenClaims> {
    const idToken = await this.exchange(code, codeVerifier);
    const payload = await this.verify(idToken);
    return {
      sub: payload.sub,
      nonce: payload.nonce,
      email: payload.email,
      email_verified: payload.email_verified,
      name: payload.name,
      given_name: payload.given_name,
      family_name: payload.family_name,
    };
  }

  /** Only the `id_token` is read; Google's access and refresh tokens are dropped (GOOG-AC-10). */
  private async exchange(code: string, codeVerifier: string): Promise<string> {
    try {
      const response = await this.fetchFn(GOOGLE_TOKEN_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          code_verifier: codeVerifier,
          client_id: this.config.clientId,
          client_secret: this.config.clientSecret,
          redirect_uri: this.config.redirectUri,
        }),
        signal: AbortSignal.timeout(GOOGLE_TIMEOUT_MS),
      });
      if (!response.ok) throw new Error('token endpoint refused');
      const body = (await response.json()) as { id_token?: unknown };
      if (typeof body.id_token !== 'string') throw new Error('no id_token');
      return body.id_token;
    } catch {
      throw new GoogleSignInFailedError('exchange_failed');
    }
  }

  private async verify(idToken: string): Promise<JWTPayload> {
    try {
      const { payload } = await jwtVerify(idToken, this.getKey, {
        algorithms: ['RS256'],
        issuer: GOOGLE_ISSUERS,
        audience: this.config.clientId,
        currentDate: this.clock.now(),
        clockTolerance: 0,
      });
      // OIDC Core §3.1.3.7: `azp`, when present, names this client.
      if (payload.azp !== undefined && payload.azp !== this.config.clientId) {
        throw new Error('azp mismatch');
      }
      return payload;
    } catch {
      throw new GoogleSignInFailedError('id_token_invalid');
    }
  }
}
