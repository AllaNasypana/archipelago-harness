import type { VerifyOutcome } from '../types';

function codeOf(body: unknown): unknown {
  return typeof body === 'object' && body !== null && 'code' in body ? body.code : undefined;
}

/** The one client mapping from the BFF answer; codes count only within `422` (web-patterns §7). */
export function verifyOutcome(status: number, body: unknown): VerifyOutcome {
  if (status === 204) return 'verified';
  if (status === 422) {
    const code = codeOf(body);
    if (code === 'verification_link_expired') return 'expired';
    if (code === 'verification_link_invalid') return 'invalid';
  }
  return 'server_error';
}
