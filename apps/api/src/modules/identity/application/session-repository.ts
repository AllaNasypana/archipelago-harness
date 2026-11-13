import type { TransactionContext } from '../../../common/unit-of-work.js';

export interface NewSession {
  userId: string;
  generation: number;
  refreshTokenHash: string;
  createdAt: Date;
  absoluteExpiresAt: Date;
  lastActivityAt: Date;
}

export interface SessionReference {
  userId: string;
  sessionId: string;
  generation: number;
}

// Port. Declaration only (US-01-01-api TEST_FIRST).
export abstract class SessionRepository {
  abstract revokeOpen(
    userId: string,
    now: Date,
    tx: TransactionContext,
  ): Promise<void>;
  abstract create(session: NewSession, tx: TransactionContext): Promise<string>;
  abstract isCurrent(
    reference: SessionReference,
    tx: TransactionContext,
  ): Promise<boolean>;
}
