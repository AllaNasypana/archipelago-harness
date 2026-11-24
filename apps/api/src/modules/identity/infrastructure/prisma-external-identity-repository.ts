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
function violatesUniqueIndex(
  error: unknown,
  fields: string[],
  index: string,
): boolean {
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
      fields.every((field) =>
        (constraint.fields as unknown[]).includes(field),
      )) ||
    constraint?.index === index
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

  /** The unique indexes are the only arbiters of racing first sign-ins: `account_exists` on the `sub`, `already_linked` on the account (AC-4, AC-5). */
  async insert(
    identity: NewExternalIdentity,
    tx: TransactionContext,
  ): Promise<void> {
    try {
      await prismaClientOf(tx).externalIdentity.create({ data: identity });
    } catch (error) {
      if (
        violatesUniqueIndex(
          error,
          ['provider', 'subject'],
          'external_identities_provider_subject_key',
        )
      ) {
        throw new GoogleSignInFailedError('account_exists');
      }
      if (
        violatesUniqueIndex(
          error,
          ['user_id', 'provider'],
          'external_identities_user_id_provider_key',
        )
      ) {
        throw new GoogleSignInFailedError('already_linked');
      }
      throw error;
    }
  }
}
