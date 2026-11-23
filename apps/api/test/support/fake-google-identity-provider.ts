import { randomUUID } from 'node:crypto';
import { GoogleIdentityProvider } from '../../src/modules/identity/application/google-identity-provider.js';
import type { GoogleIdTokenClaims } from '../../src/modules/identity/domain/google-claims.js';
import { uniqueTestEmail } from './identity-fixtures.js';

/** The nonce of the default claims; request bodies of the tests use it too (the port never sees the nonce). */
export const GOOGLE_NONCE = 'test-nonce-0123456789-abcdefgh';
/** Valid against the request DTO (RFC 7636 grammar, 43..128). */
export const GOOGLE_CODE_VERIFIER = 'v'.repeat(43);
export const GOOGLE_CODE = '4/0AY0e-g7-test-authorization-code';

/** Verified claims of a new Google user; every field can be overridden (a missing claim = `undefined`). */
export function googleClaims(
  overrides: Partial<Record<keyof GoogleIdTokenClaims, unknown>> = {},
): GoogleIdTokenClaims {
  return {
    sub: `sub-${randomUUID()}`,
    nonce: GOOGLE_NONCE,
    email: uniqueTestEmail(),
    email_verified: true,
    name: 'Ada Lovelace',
    given_name: 'Ada',
    family_name: 'Lovelace',
    ...overrides,
  };
}

/**
 * Replaces the Google port in int and e2e tests: answers scripted claims (default: fresh ones) or
 * a scripted error, and records every call, so `calls.length` proves "Google was not called".
 */
export class FakeGoogleIdentityProvider extends GoogleIdentityProvider {
  readonly calls: { code: string; codeVerifier: string }[] = [];
  /** The claims to answer; a function is called per request. `null` = fresh default claims. */
  claims: GoogleIdTokenClaims | (() => GoogleIdTokenClaims) | null = null;
  failure: Error | null = null;

  authenticate(command: {
    code: string;
    codeVerifier: string;
  }): Promise<GoogleIdTokenClaims> {
    this.calls.push(command);
    if (this.failure) return Promise.reject(this.failure);
    const claims =
      typeof this.claims === 'function'
        ? this.claims()
        : (this.claims ?? googleClaims());
    return Promise.resolve(claims);
  }
}
