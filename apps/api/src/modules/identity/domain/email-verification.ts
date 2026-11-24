export const VERIFICATION_TOKEN_TTL_SECONDS = 86_400;

export interface VerificationTokenState {
  expiresAt: Date;
  consumedAt: Date | null;
  invalidatedAt: Date | null;
}

export type VerificationOutcome = 'valid' | 'expired' | 'invalid';

export function verificationExpiresAt(now: Date): Date {
  return new Date(now.getTime() + VERIFICATION_TOKEN_TTL_SECONDS * 1000);
}

/** The boundary is exclusive: at `now == expiresAt` an unused token is `expired` (BR-004). */
export function verificationOutcome(
  row: VerificationTokenState | null,
  now: Date,
): VerificationOutcome {
  if (!row || row.consumedAt || row.invalidatedAt) return 'invalid';
  return now < row.expiresAt ? 'valid' : 'expired';
}
