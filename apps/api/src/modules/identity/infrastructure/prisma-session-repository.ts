import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../infrastructure/database/generated/prisma/client.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  SessionRepository,
  type NewSession,
  type RevokeSession,
  type RotateRefreshToken,
  type SessionSnapshot,
} from '../application/session-repository.js';

@Injectable()
export class PrismaSessionRepository extends SessionRepository {
  async revokeOpen(
    userId: string,
    now: Date,
    tx: TransactionContext,
  ): Promise<void> {
    await prismaClientOf(tx).authSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: now },
    });
  }

  async create(session: NewSession, tx: TransactionContext): Promise<string> {
    const { id } = await prismaClientOf(tx).authSession.create({
      data: session,
      select: { id: true },
    });
    return id;
  }

  findById(
    sessionId: string,
    tx: TransactionContext,
  ): Promise<SessionSnapshot | null> {
    return this.findSnapshot(Prisma.sql`s.id = ${sessionId}::uuid`, tx);
  }

  findByRefreshTokenHash(
    hash: string,
    tx: TransactionContext,
  ): Promise<SessionSnapshot | null> {
    return this.findSnapshot(Prisma.sql`s.refresh_token_hash = ${hash}`, tx);
  }

  async rotate(
    { sessionId, currentHash, nextHash, now }: RotateRefreshToken,
    tx: TransactionContext,
  ): Promise<boolean> {
    const { count } = await prismaClientOf(tx).authSession.updateMany({
      where: { id: sessionId, refreshTokenHash: currentHash, revokedAt: null },
      data: { refreshTokenHash: nextHash, lastActivityAt: now },
    });
    return count === 1;
  }

  async revoke(
    { sessionId, currentHash, now }: RevokeSession,
    tx: TransactionContext,
  ): Promise<boolean> {
    const { count } = await prismaClientOf(tx).authSession.updateMany({
      where: { id: sessionId, refreshTokenHash: currentHash, revokedAt: null },
      data: { revokedAt: now },
    });
    return count === 1;
  }

  /** One statement: the session row and the user's current generation. No lifetime rule in SQL. */
  private async findSnapshot(
    condition: Prisma.Sql,
    tx: TransactionContext,
  ): Promise<SessionSnapshot | null> {
    const rows = await prismaClientOf(tx).$queryRaw<SessionSnapshot[]>`
      SELECT s.id::text AS "sessionId", s.user_id::text AS "userId", s.generation,
             u.session_generation AS "userGeneration",
             (s.revoked_at IS NOT NULL) AS revoked,
             s.absolute_expires_at AS "absoluteExpiresAt",
             s.last_activity_at AS "lastActivityAt"
      FROM app.auth_sessions s
      JOIN app.users u ON u.id = s.user_id
      WHERE ${condition}`;
    return rows[0] ?? null;
  }
}
