import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { PasswordResetTokenState } from '../domain/password-reset.js';

export interface NewPasswordResetToken {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  now: Date;
}

export interface StoredPasswordResetToken extends PasswordResetTokenState {
  id: string;
  userId: string;
}

export abstract class PasswordResetTokenRepository {
  /** Invalidates the user's unused tokens at `now`, then stores the new one. */
  abstract issue(
    token: NewPasswordResetToken,
    tx: TransactionContext,
  ): Promise<void>;

  /** Reads the row for `tokenHash` without a lock; `null` when unknown (pre-check, US-01-10-api). */
  abstract find(
    tokenHash: string,
    tx: TransactionContext,
  ): Promise<StoredPasswordResetToken | null>;

  /** Reads the row for `tokenHash` under a row lock (`FOR UPDATE`); `null` when unknown. */
  abstract findForUpdate(
    tokenHash: string,
    tx: TransactionContext,
  ): Promise<StoredPasswordResetToken | null>;

  /** `true` only when this call moved an unused, not-invalidated row to consumed at `now`. */
  abstract consume(
    id: string,
    now: Date,
    tx: TransactionContext,
  ): Promise<boolean>;
}
