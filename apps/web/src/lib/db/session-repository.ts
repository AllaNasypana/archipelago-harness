import 'server-only';
import { getPrisma } from './prisma';

export interface SessionRow {
  idHash: string;
  userId: string;
  accessToken: string;
  refreshToken: string;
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

/** Updates only a still-valid row; returns whether one was updated. */
export async function updateSessionCredentials(
  hash: string,
  credentials: { accessToken: string; refreshToken: string },
  now: Date,
): Promise<boolean> {
  const { count } = await getPrisma().session.updateMany({
    where: { idHash: hash, expiresAt: { gt: now } },
    data: {
      accessToken: credentials.accessToken,
      refreshToken: credentials.refreshToken,
    },
  });
  return count === 1;
}

/** Idempotent: deleting an unknown hash is not an error. */
export async function deleteSessionByHash(hash: string): Promise<void> {
  await getPrisma().session.deleteMany({ where: { idHash: hash } });
}
