import type { TransactionContext } from '../../../common/unit-of-work.js';

export interface AccountCredentials {
  userId: string;
  passwordHash: string | null;
}

export interface AdvanceSessionGeneration {
  userId: string;
  verifiedHash: string;
  rehash: string | null;
}

/** Plain read model of the signed-in user's profile (US-01-13-api). */
export interface AccountProfile {
  fullName: string;
  email: string;
  emailVerifiedAt: Date | null;
}

/** What the resend use case reads under the row lock (US-01-14-api). */
export interface VerificationRequestState {
  emailVerifiedAt: Date | null;
  verificationEmailRequestedAt: Date | null;
}

/** Command of the password reset (US-01-10-api). */
export interface ResetPassword {
  userId: string;
  passwordHash: string;
  now: Date;
}

/** What the Google link reads under the row lock (US-01-17-api). */
export interface LinkTarget {
  userId: string;
  emailVerifiedAt: Date | null;
}

/** Command of the Google link (US-01-17-api). */
export interface ApplyGoogleLink {
  userId: string;
  removePassword: boolean;
  now: Date;
}

/** A new account row (US-01-03-api); `emailNormalized` is `normalizeEmail(email)`. */
export interface NewUser {
  email: string;
  emailNormalized: string;
  fullName: string;
  /** `null` for a Google-only account (US-01-16-api). */
  passwordHash: string | null;
  /** `null` for registration; Google creates a Verified account (US-01-16-api). */
  emailVerifiedAt: Date | null;
  timeZone: string;
  termsAcceptedAt: Date;
  /**
   * Anchor of the resend cooldown; registration counts as the first request (D-01-32).
   * `null` for Google, where no verification email was requested.
   */
  verificationEmailRequestedAt: Date | null;
}

// Port. Declaration only (US-01-01-api TEST_FIRST).
export abstract class AccountRepository {
  /** Returns the new user's id; throws `EmailAlreadyRegisteredError` when the email is taken. */
  abstract insertUser(user: NewUser, tx: TransactionContext): Promise<string>;

  abstract findCredentials(
    emailNormalized: string,
    tx: TransactionContext,
  ): Promise<AccountCredentials | null>;

  /** `null` means the stored hash no longer equals `verifiedHash` (F11). */
  abstract advanceSessionGeneration(
    command: AdvanceSessionGeneration,
    tx: TransactionContext,
  ): Promise<number | null>;

  /** Bumps `session_generation` unconditionally, locking the user row; returns the new value (US-01-16-api). */
  abstract advanceSessionGenerationOf(
    userId: string,
    tx: TransactionContext,
  ): Promise<number>;

  abstract findAccount(
    userId: string,
    tx: TransactionContext,
  ): Promise<AccountProfile | null>;

  /** Sets the value only where it is null, so a verified email is never overwritten (EV-AC-05). */
  abstract markEmailVerified(
    userId: string,
    now: Date,
    tx: TransactionContext,
  ): Promise<void>;

  /** Locks the user row (`FOR UPDATE`) and reads its verification state; `null` for an unknown id. */
  abstract lockVerificationRequest(
    userId: string,
    tx: TransactionContext,
  ): Promise<VerificationRequestState | null>;

  abstract recordVerificationEmailRequest(
    userId: string,
    at: Date,
    tx: TransactionContext,
  ): Promise<void>;

  /**
   * Stores the new hash unconditionally (RESET-05), bumps `sessionGeneration`, sets `emailVerifiedAt`
   * only where it is null, and locks the user row. Returns the account's `emailNormalized`.
   */
  abstract resetPassword(
    command: ResetPassword,
    tx: TransactionContext,
  ): Promise<string>;

  /** Locks the user row (`FOR UPDATE`) found by its normalized email; `null` when none (US-01-17-api). */
  abstract lockLinkTarget(
    emailNormalized: string,
    tx: TransactionContext,
  ): Promise<LinkTarget | null>;

  /** One statement: verifies the email, optionally removes the password, bumps the generation; returns it. */
  abstract applyGoogleLink(
    command: ApplyGoogleLink,
    tx: TransactionContext,
  ): Promise<number>;
}
