import 'server-only';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';
import { parseDatabaseConfig, pgSettings } from './database-config';

const globalForPrisma = globalThis as unknown as { bffPrisma?: PrismaClient };

function createPrisma(): PrismaClient {
  const { poolConfig, adapterOptions } = pgSettings(parseDatabaseConfig(process.env));
  return new PrismaClient({ adapter: new PrismaPg(poolConfig, adapterOptions) });
}

/** Lazy: nothing reads the environment or connects at import time, so `next build` needs no `.env`. */
export function getPrisma(): PrismaClient {
  globalForPrisma.bffPrisma ??= createPrisma();
  return globalForPrisma.bffPrisma;
}
