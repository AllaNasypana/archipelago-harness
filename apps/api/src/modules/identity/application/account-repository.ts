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

// Port. Declaration only (US-01-01-api TEST_FIRST).
export abstract class AccountRepository {
  abstract findCredentials(
    emailNormalized: string,
    tx: TransactionContext,
  ): Promise<AccountCredentials | null>;

  /** `null` means the stored hash no longer equals `verifiedHash` (F11). */
  abstract advanceSessionGeneration(
    command: AdvanceSessionGeneration,
    tx: TransactionContext,
  ): Promise<number | null>;

  abstract findAccount(
    userId: string,
    tx: TransactionContext,
  ): Promise<AccountProfile | null>;
}
