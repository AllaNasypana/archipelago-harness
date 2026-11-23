import type { TransactionContext } from '../../../common/unit-of-work.js';

export interface NewPasswordResetToken {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  now: Date;
}

export abstract class PasswordResetTokenRepository {
  /** Invalidates the user's unused tokens at `now`, then stores the new one. */
  abstract issue(
    token: NewPasswordResetToken,
    tx: TransactionContext,
  ): Promise<void>;
}
