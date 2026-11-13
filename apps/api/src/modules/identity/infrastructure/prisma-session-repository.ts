import { Injectable } from '@nestjs/common';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  SessionRepository,
  type NewSession,
  type SessionReference,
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

  async isCurrent(
    { userId, sessionId, generation }: SessionReference,
    tx: TransactionContext,
  ): Promise<boolean> {
    const session = await prismaClientOf(tx).authSession.findFirst({
      where: {
        id: sessionId,
        userId,
        generation,
        revokedAt: null,
        user: { sessionGeneration: generation },
      },
      select: { id: true },
    });
    return session !== null;
  }
}
