import 'server-only';
import { Prisma } from '@/generated/prisma/client';
import { BFF_DB_SCHEMA } from './database-config';
import { getPrisma } from './prisma';

export interface SessionRow {
  idHash: string;
  userId: string;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date | null;
  expiresAt: Date;
  createdAt: Date;
}
export type NewSessionRow = Omit<SessionRow, 'createdAt'>;

/** Replaces `replacedHash` and inserts the new row in one transaction. */
export async function insertSession(row: NewSessionRow, replacedHash?: string): Promise<void> {
  const prisma = getPrisma();
  await prisma.$transaction(async (tx) => {
    if (replacedHash) await tx.session.deleteMany({ where: { idHash: replacedHash } });
    await tx.session.create({ data: row });
  });
}

export async function findSessionByHash(hash: string): Promise<SessionRow | null> {
  return getPrisma().session.findUnique({ where: { idHash: hash } });
}

/** Idempotent: deleting an unknown hash is not an error. */
export async function deleteSessionByHash(hash: string): Promise<void> {
  await getPrisma().session.deleteMany({ where: { idHash: hash } });
}

const SESSION_TABLE = Prisma.raw(`"${BFF_DB_SCHEMA}"."session"`);

/** Row lock until the transaction ends; the schema is named, so `search_path` does not matter. */
export async function lockSessionRow(tx: Prisma.TransactionClient, hash: string): Promise<void> {
  await tx.$queryRaw`SELECT 1 FROM ${SESSION_TABLE} WHERE "id_hash" = ${hash} FOR UPDATE`;
}

export type RenewedRowCredentials = {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date;
};

/**
 * Runs `fn` under a row lock with the row re-read inside the lock; a missing or ended row is
 * `null`. `save` never touches `expiresAt`.
 */
export async function withLockedSession<T>(
  hash: string,
  now: Date,
  fn: (
    row: SessionRow | null,
    save: (credentials: RenewedRowCredentials) => Promise<void>,
  ) => Promise<T>,
): Promise<T> {
  return getPrisma().$transaction(
    async (tx) => {
      await lockSessionRow(tx, hash);
      const found = await tx.session.findUnique({ where: { idHash: hash } });
      const row = found && found.expiresAt > now ? found : null;
      const save = async ({
        accessToken,
        refreshToken,
        accessTokenExpiresAt,
      }: RenewedRowCredentials) => {
        await tx.session.update({
          where: { idHash: hash },
          data: { accessToken, refreshToken, accessTokenExpiresAt },
        });
      };
      return fn(row, save);
    },
    { maxWait: 5_000, timeout: 15_000 },
  );
}

/**
 * Deletes the row under the same lock `withLockedSession` takes, so a renewal in flight finishes
 * first; returns the stored refresh token. No expiry filter: a lapsed row is deleted too.
 */
export async function deleteLockedSession(hash: string): Promise<string | null> {
  return getPrisma().$transaction(
    async (tx) => {
      await lockSessionRow(tx, hash);
      const row = await tx.session.findUnique({ where: { idHash: hash } });
      if (!row) return null;
      await tx.session.delete({ where: { idHash: hash } });
      return row.refreshToken;
    },
    { maxWait: 5_000, timeout: 15_000 },
  );
}
