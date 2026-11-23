import type { GoogleIdTokenClaims } from '../domain/google-claims.js';

// Port (US-01-16-api). Throws only `GoogleSignInFailedError` (`exchange_failed` / `id_token_invalid`).
export abstract class GoogleIdentityProvider {
  abstract authenticate(command: {
    code: string;
    codeVerifier: string;
  }): Promise<GoogleIdTokenClaims>;
}
