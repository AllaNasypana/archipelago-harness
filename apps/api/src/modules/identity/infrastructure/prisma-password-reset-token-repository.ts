import { Injectable } from '@nestjs/common';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  PasswordResetTokenRepository,
  type NewPasswordResetToken,
} from '../application/password-reset-token-repository.js';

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
}
