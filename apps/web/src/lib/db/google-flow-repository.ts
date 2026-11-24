import 'server-only';
import { Prisma } from '@/generated/prisma/client';
import { getPrisma } from './prisma';

export interface GoogleFlowRow {
  idHash: string;
  state: string;
  nonce: string;
  codeVerifier: string;
  origin: string;
  locale: string;
  reason: string | null;
  returnTo: string | null;
  timeZone: string | null;
  expiresAt: Date;
  createdAt: Date;
}
export type NewGoogleFlow = Omit<GoogleFlowRow, 'createdAt'>;

export async function insertGoogleFlow(row: NewGoogleFlow): Promise<void> {
  await getPrisma().googleAuthFlow.create({ data: row });
}

export async function deleteExpiredGoogleFlows(now: Date): Promise<void> {
  await getPrisma().googleAuthFlow.deleteMany({ where: { expiresAt: { lte: now } } });
}

/** One `DELETE ... RETURNING`: a second call with the same hash finds nothing. */
export async function takeGoogleFlowByHash(hash: string): Promise<GoogleFlowRow | null> {
  try {
    return await getPrisma().googleAuthFlow.delete({ where: { idHash: hash } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return null;
    }
    throw error;
  }
}
