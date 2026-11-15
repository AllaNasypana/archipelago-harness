import 'server-only';
import type { PoolConfig } from 'pg';

const BFF_DB_USER = 'bff_user';
export const BFF_DB_SCHEMA = 'bff';

export interface DatabaseConfig {
  url: string;
  user: string;
  schema: string;
}

export interface PgSettings {
  poolConfig: PoolConfig;
  adapterOptions: { schema: string };
}

/** Messages name the failed check only, never the URL or the password (AGENTS.md §7). */
export function parseDatabaseConfig(env: Record<string, string | undefined>): DatabaseConfig {
  const url = env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is missing');

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('DATABASE_URL is not a valid URL');
  }
  if (parsed.username !== BFF_DB_USER) {
    throw new Error(`DATABASE_URL user must be ${BFF_DB_USER}`);
  }
  if (parsed.searchParams.get('schema') !== BFF_DB_SCHEMA) {
    throw new Error(`DATABASE_URL schema must be ${BFF_DB_SCHEMA}`);
  }
  return { url, user: BFF_DB_USER, schema: BFF_DB_SCHEMA };
}

/** The adapter qualifies generated queries; the session `search_path` covers raw queries. */
export function pgSettings(config: DatabaseConfig): PgSettings {
  return {
    poolConfig: { connectionString: config.url, options: `-c search_path=${config.schema}` },
    adapterOptions: { schema: config.schema },
  };
}
