import type { CounterState } from './attempt-counter.js';
import {
  verificationOutcome,
  type VerificationOutcome,
  type VerificationTokenState,
} from './email-verification.js';
import { resendCooldown, type ResendCooldown } from './verification-resend.js';

/** A reset link is valid strictly before `issue time + 30 minutes` (BR-004, RESET-02). */
export const RESET_TOKEN_TTL_SECONDS = 1800;

export function resetTokenExpiresAt(now: Date): Date {
  return new Date(now.getTime() + RESET_TOKEN_TTL_SECONDS * 1000);
}

/**
 * The `password_reset` account counter counts every accepted request and is never cleared, so with
 * `failureCount > 0` its `lastFailureAt` is the last accepted request (D-01-33).
 */
export function passwordResetCooldown(
  counter: CounterState,
  now: Date,
): ResendCooldown {
  return resendCooldown(
    counter.failureCount > 0 ? counter.lastFailureAt : null,
    now,
  );
}

export type PasswordResetTokenState = VerificationTokenState;

/** Same one-time-token rules as email verification; the expiry boundary is exclusive (RESET-02). */
export function passwordResetOutcome(
  row: PasswordResetTokenState | null,
  now: Date,
): VerificationOutcome {
  return verificationOutcome(row, now);
}
