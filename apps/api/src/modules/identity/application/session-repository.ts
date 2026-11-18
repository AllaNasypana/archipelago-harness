import type { TransactionContext } from '../../../common/unit-of-work.js';

export interface NewSession {
  userId: string;
  generation: number;
  refreshTokenHash: string;
  createdAt: Date;
  absoluteExpiresAt: Date;
  lastActivityAt: Date;
}

export interface SessionSnapshot {
  sessionId: string;
  userId: string;
  generation: number;
  userGeneration: number;
  revoked: boolean;
  absoluteExpiresAt: Date;
  lastActivityAt: Date;
}

export interface RotateRefreshToken {
  sessionId: string;
  currentHash: string;
  nextHash: string;
  now: Date;
}

export interface RevokeSession {
  sessionId: string;
  currentHash: string;
  now: Date;
}

// Port.
export abstract class SessionRepository {
  abstract revokeOpen(
    userId: string,
    now: Date,
    tx: TransactionContext,
  ): Promise<void>;
  abstract create(session: NewSession, tx: TransactionContext): Promise<string>;
  abstract findById(
    sessionId: string,
    tx: TransactionContext,
  ): Promise<SessionSnapshot | null>;
  abstract findByRefreshTokenHash(
    hash: string,
    tx: TransactionContext,
  ): Promise<SessionSnapshot | null>;
  /**
   * Conditional on the current hash and an open row, so of two concurrent refreshes only one
   * matches. It does not compare generations: every `sessionGeneration` bump must revoke the
   * user's open sessions in the same transaction (ADR-010).
   */
  abstract rotate(
    command: RotateRefreshToken,
    tx: TransactionContext,
  ): Promise<boolean>;
  /**
   * Conditional on the current hash and an open row; `false` when a concurrent refresh rotated the
   * hash or the row is already revoked. Touches only `revokedAt`.
   */
  abstract revoke(
    command: RevokeSession,
    tx: TransactionContext,
  ): Promise<boolean>;
}
