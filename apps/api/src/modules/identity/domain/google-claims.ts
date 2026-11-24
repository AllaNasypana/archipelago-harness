import { isEmailAddress } from './email.js';
import { GoogleSignInFailedError } from './errors.js';

/** The verified claims of a Google ID token; Google may omit any but `sub` (US-01-16-api). */
export interface GoogleIdTokenClaims {
  sub: unknown;
  nonce: unknown;
  email: unknown;
  email_verified: unknown;
  name: unknown;
  given_name: unknown;
  family_name: unknown;
}

const MAX_SUBJECT_UNITS = 255;
const MAX_EMAIL_UNITS = 254;

/** OIDC Core §2: `sub` is a non-empty string of at most 255 units; `nonce` must equal the request's. */
export function verifiedSubject(
  claims: GoogleIdTokenClaims,
  expectedNonce: string,
): string {
  const { sub } = claims;
  if (
    typeof sub !== 'string' ||
    sub.length === 0 ||
    sub.length > MAX_SUBJECT_UNITS
  ) {
    throw new GoogleSignInFailedError('id_token_invalid');
  }
  if (claims.nonce !== expectedNonce) {
    throw new GoogleSignInFailedError('nonce_mismatch');
  }
  return sub;
}

/** The trimmed email an account may be created with (GOOG-AC-12, D-01-11 §3). */
export function creatableEmail(claims: GoogleIdTokenClaims): string {
  if (claims.email_verified !== true) {
    throw new GoogleSignInFailedError('email_unverified');
  }
  const email =
    typeof claims.email === 'string' ? claims.email.trim() : undefined;
  if (
    email === undefined ||
    email.length > MAX_EMAIL_UNITS ||
    !isEmailAddress(email)
  ) {
    throw new GoogleSignInFailedError('email_unusable');
  }
  return email;
}
