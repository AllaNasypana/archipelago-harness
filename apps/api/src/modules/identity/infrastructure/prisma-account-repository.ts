import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../infrastructure/database/generated/prisma/client.js';
import { EmailAlreadyRegisteredError } from '../domain/errors.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  AccountRepository,
  type AccountCredentials,
  type AccountProfile,
  type AdvanceSessionGeneration,
  type ApplyGoogleLink,
  type LinkTarget,
  type NewUser,
  type ResetPassword,
  type VerificationRequestState,
} from '../application/account-repository.js';

/** Under `@prisma/adapter-pg` the violated constraint is in `meta.driverAdapterError.cause`, not `meta.target`. */
function isEmailNormalizedConflict(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  if (error.code !== 'P2002') return false;
  const cause = (
    error.meta as
      { driverAdapterError?: { cause?: { constraint?: unknown } } } | undefined
  )?.driverAdapterError?.cause;
  const constraint = cause?.constraint as
    { fields?: unknown; index?: unknown } | undefined;
  return (
    (Array.isArray(constraint?.fields) &&
      constraint.fields.includes('email_normalized')) ||
    constraint?.index === 'users_email_normalized_key'
  );
}

@Injectable()
export class PrismaAccountRepository extends AccountRepository {
  /**
   * No pre-check: the unique index on `email_normalized` is the only arbiter, so two racing
   * registrations cannot both pass (Q9). Only that constraint maps to the domain error.
   */
  async insertUser(user: NewUser, tx: TransactionContext): Promise<string> {
    try {
      const { id } = await prismaClientOf(tx).user.create({
        data: user,
        select: { id: true },
      });
      return id;
    } catch (error) {
      if (isEmailNormalizedConflict(error)) {
        throw new EmailAlreadyRegisteredError();
      }
      throw error;
    }
  }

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

  async advanceSessionGenerationOf(
    userId: string,
    tx: TransactionContext,
  ): Promise<number> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { session_generation: number }[]
    >`
      UPDATE app.users
      SET session_generation = session_generation + 1,
          updated_at = now()
      WHERE id = ${userId}::uuid
      RETURNING session_generation`;
    const row = rows[0];
    if (!row) throw new Error('user row missing');
    return row.session_generation;
  }

  async markEmailVerified(
    userId: string,
    now: Date,
    tx: TransactionContext,
  ): Promise<void> {
    await prismaClientOf(tx).user.updateMany({
      where: { id: userId, emailVerifiedAt: null },
      data: { emailVerifiedAt: now },
    });
  }

  /** One statement: it locks the row, so the hash, generation and verification change together. */
  async resetPassword(
    { userId, passwordHash, now }: ResetPassword,
    tx: TransactionContext,
  ): Promise<string> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { email_normalized: string }[]
    >`
      UPDATE app.users
      SET password_hash = ${passwordHash},
          session_generation = session_generation + 1,
          email_verified_at = COALESCE(email_verified_at, ${now}),
          updated_at = now()
      WHERE id = ${userId}::uuid
      RETURNING email_normalized`;
    const row = rows[0];
    if (!row) throw new Error('user row missing');
    return row.email_normalized;
  }

  /** Raw SQL because Prisma has no `FOR UPDATE`; the lock serializes concurrent links of one account. */
  async lockLinkTarget(
    emailNormalized: string,
    tx: TransactionContext,
  ): Promise<LinkTarget | null> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { id: string; email_verified_at: Date | null }[]
    >`SELECT id, email_verified_at FROM app.users WHERE email_normalized = ${emailNormalized} FOR UPDATE`;
    const row = rows[0];
    if (!row) return null;
    return { userId: row.id, emailVerifiedAt: row.email_verified_at };
  }

  async applyGoogleLink(
    { userId, removePassword, now }: ApplyGoogleLink,
    tx: TransactionContext,
  ): Promise<number> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { session_generation: number }[]
    >`
      UPDATE app.users
      SET email_verified_at = COALESCE(email_verified_at, ${now}),
          password_hash = CASE WHEN ${removePassword} THEN NULL ELSE password_hash END,
          session_generation = session_generation + 1,
          updated_at = now()
      WHERE id = ${userId}::uuid
      RETURNING session_generation`;
    const row = rows[0];
    if (!row) throw new Error('user row missing');
    return row.session_generation;
  }

  async lockVerificationRequest(
    userId: string,
    tx: TransactionContext,
  ): Promise<VerificationRequestState | null> {
    const rows = await prismaClientOf(tx).$queryRaw<
      {
        email_verified_at: Date | null;
        verification_email_requested_at: Date | null;
      }[]
    >`SELECT email_verified_at, verification_email_requested_at FROM app.users WHERE id = ${userId}::uuid FOR UPDATE`;
    const row = rows[0];
    if (!row) return null;
    return {
      emailVerifiedAt: row.email_verified_at,
      verificationEmailRequestedAt: row.verification_email_requested_at,
    };
  }

  async recordVerificationEmailRequest(
    userId: string,
    at: Date,
    tx: TransactionContext,
  ): Promise<void> {
    await prismaClientOf(tx).user.update({
      where: { id: userId },
      data: { verificationEmailRequestedAt: at },
    });
  }
}
