import { Injectable } from '@nestjs/common';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  PasswordResetTokenRepository,
  type NewPasswordResetToken,
  type StoredPasswordResetToken,
} from '../application/password-reset-token-repository.js';

interface TokenRow {
  id: string;
  user_id: string;
  expires_at: Date;
  consumed_at: Date | null;
  invalidated_at: Date | null;
}

@Injectable()
export class PrismaPasswordResetTokenRepository extends PasswordResetTokenRepository {
  async issue(
    { userId, tokenHash, expiresAt, now }: NewPasswordResetToken,
    tx: TransactionContext,
  ): Promise<void> {
    const client = prismaClientOf(tx);
    await client.passwordResetToken.updateMany({
      where: { userId, consumedAt: null, invalidatedAt: null },
      data: { invalidatedAt: now },
    });
    await client.passwordResetToken.create({
      data: { userId, tokenHash, expiresAt },
    });
  }

  async find(
    tokenHash: string,
    tx: TransactionContext,
  ): Promise<StoredPasswordResetToken | null> {
    return prismaClientOf(tx).passwordResetToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        consumedAt: true,
        invalidatedAt: true,
      },
    });
  }

  /** Raw SQL because Prisma has no `FOR UPDATE`; the hash is a bound parameter. */
  async findForUpdate(
    tokenHash: string,
    tx: TransactionContext,
  ): Promise<StoredPasswordResetToken | null> {
    const rows = await prismaClientOf(tx).$queryRaw<TokenRow[]>`
      SELECT id, user_id, expires_at, consumed_at, invalidated_at
      FROM app.password_reset_tokens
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
    const { count } = await prismaClientOf(tx).passwordResetToken.updateMany({
      where: { id, consumedAt: null, invalidatedAt: null },
      data: { consumedAt: now },
    });
    return count === 1;
  }
}
