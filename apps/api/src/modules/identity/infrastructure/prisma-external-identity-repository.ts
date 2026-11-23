import { Injectable } from '@nestjs/common';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { Prisma } from '../../../infrastructure/database/generated/prisma/client.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  ExternalIdentityRepository,
  type IdentityProvider,
  type NewExternalIdentity,
} from '../application/external-identity-repository.js';
import { GoogleSignInFailedError } from '../domain/errors.js';

/** Under `@prisma/adapter-pg` the violated constraint is in `meta.driverAdapterError.cause`, not `meta.target`. */
function isProviderSubjectConflict(error: unknown): boolean {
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
      constraint.fields.includes('provider') &&
      constraint.fields.includes('subject')) ||
    constraint?.index === 'external_identities_provider_subject_key'
  );
}

@Injectable()
export class PrismaExternalIdentityRepository extends ExternalIdentityRepository {
  async findUserIdBySubject(
    provider: IdentityProvider,
    subject: string,
    tx: TransactionContext,
  ): Promise<string | null> {
    const row = await prismaClientOf(tx).externalIdentity.findUnique({
      where: { provider_subject: { provider, subject } },
      select: { userId: true },
    });
    return row?.userId ?? null;
  }

  /** The unique index is the only arbiter of two racing first sign-ins (AC-4). */
  async insert(
    identity: NewExternalIdentity,
    tx: TransactionContext,
  ): Promise<void> {
    try {
      await prismaClientOf(tx).externalIdentity.create({ data: identity });
    } catch (error) {
      if (isProviderSubjectConflict(error)) {
        throw new GoogleSignInFailedError('account_exists');
      }
      throw error;
    }
  }
}
