import { Injectable } from '@nestjs/common';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  AccountRepository,
  type AccountCredentials,
  type AccountProfile,
  type AdvanceSessionGeneration,
} from '../application/account-repository.js';

@Injectable()
export class PrismaAccountRepository extends AccountRepository {
  async findCredentials(
    emailNormalized: string,
    tx: TransactionContext,
  ): Promise<AccountCredentials | null> {
    const user = await prismaClientOf(tx).user.findUnique({
      where: { emailNormalized },
      select: { id: true, passwordHash: true },
    });
    return user ? { userId: user.id, passwordHash: user.passwordHash } : null;
  }

  findAccount(
    userId: string,
    tx: TransactionContext,
  ): Promise<AccountProfile | null> {
    return prismaClientOf(tx).user.findUnique({
      where: { id: userId },
      select: { fullName: true, email: true, emailVerifiedAt: true },
    });
  }

  /**
   * One conditional `UPDATE`: after waiting for the row lock PostgreSQL re-evaluates the `WHERE`
   * on the newest row version, so a password change committed after the verify matches no row
   * (F11). Raw SQL because the guarantee depends on the condition belonging to the same statement.
   */
  async advanceSessionGeneration(
    { userId, verifiedHash, rehash }: AdvanceSessionGeneration,
    tx: TransactionContext,
  ): Promise<number | null> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { session_generation: number }[]
    >`
      UPDATE app.users
      SET session_generation = session_generation + 1,
          password_hash = COALESCE(${rehash}, password_hash),
          updated_at = now()
      WHERE id = ${userId}::uuid AND password_hash = ${verifiedHash}
      RETURNING session_generation`;
    return rows[0]?.session_generation ?? null;
  }
}
