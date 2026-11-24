import { Injectable } from '@nestjs/common';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  EmailVerificationRepository,
  type NewVerificationToken,
  type StoredVerificationToken,
} from '../application/email-verification-repository.js';

interface TokenRow {
  id: string;
  user_id: string;
  expires_at: Date;
  consumed_at: Date | null;
  invalidated_at: Date | null;
}

@Injectable()
export class PrismaEmailVerificationRepository extends EmailVerificationRepository {
  async issue(
    { userId, tokenHash, expiresAt, now }: NewVerificationToken,
    tx: TransactionContext,
  ): Promise<void> {
    await this.invalidateUnused(userId, now, tx);
    await prismaClientOf(tx).emailVerificationToken.create({
      data: { userId, tokenHash, expiresAt },
    });
  }

  async invalidateUnused(
    userId: string,
    now: Date,
    tx: TransactionContext,
  ): Promise<void> {
    await prismaClientOf(tx).emailVerificationToken.updateMany({
      where: { userId, consumedAt: null, invalidatedAt: null },
      data: { invalidatedAt: now },
    });
  }

  /** Raw SQL because Prisma has no `FOR UPDATE`; the hash is a bound parameter. */
  async findForUpdate(
    tokenHash: string,
    tx: TransactionContext,
  ): Promise<StoredVerificationToken | null> {
    const rows = await prismaClientOf(tx).$queryRaw<TokenRow[]>`
      SELECT id, user_id, expires_at, consumed_at, invalidated_at
      FROM app.email_verification_tokens
      WHERE token_hash = ${tokenHash}
      FOR UPDATE`;
    const row = rows[0];
    return row
      ? {
          id: row.id,
          userId: row.user_id,
          expiresAt: row.expires_at,
          consumedAt: row.consumed_at,
          invalidatedAt: row.invalidated_at,
        }
      : null;
  }

  async consume(
    id: string,
    now: Date,
    tx: TransactionContext,
  ): Promise<boolean> {
    const { count } = await prismaClientOf(
      tx,
    ).emailVerificationToken.updateMany({
      where: { id, consumedAt: null, invalidatedAt: null },
      data: { consumedAt: now },
    });
    return count === 1;
  }
}
