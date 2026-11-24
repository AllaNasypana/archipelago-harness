import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { VerificationTokenState } from '../domain/email-verification.js';

export interface NewVerificationToken {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  now: Date;
}

export interface StoredVerificationToken extends VerificationTokenState {
  id: string;
  userId: string;
}

export abstract class EmailVerificationRepository {
  /** Invalidates the user's unused tokens at `now`, then stores the new one. */
  abstract issue(
    token: NewVerificationToken,
    tx: TransactionContext,
  ): Promise<void>;

  /** Sets `invalidatedAt = now` on the user's tokens that are neither consumed nor invalidated. */
  abstract invalidateUnused(
    userId: string,
    now: Date,
    tx: TransactionContext,
  ): Promise<void>;

  /** Locks the row until the transaction ends, so concurrent verifies queue behind it. */
  abstract findForUpdate(
    tokenHash: string,
    tx: TransactionContext,
  ): Promise<StoredVerificationToken | null>;

  /** `true` only when this call moved an unused, not-invalidated row to consumed. */
  abstract consume(
    id: string,
    now: Date,
    tx: TransactionContext,
  ): Promise<boolean>;
}
