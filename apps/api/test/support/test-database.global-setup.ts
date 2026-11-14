import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { testDatabaseUrl } from './test-database-url.js';

/** Creates (first run) and migrates `archipelago_test`; the dev database is never touched. */
export default async function setup(): Promise<void> {
  const connectionString = testDatabaseUrl(process.env);
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    cwd: fileURLToPath(new URL('../../', import.meta.url)),
    env: { ...process.env, DATABASE_URL: connectionString },
    stdio: 'inherit',
  });

  // Rows left by a crashed run would still be inside their window under the fixed FakeClock START.
  // Guarded only because TEST_FIRST runs before the migration exists; IMPLEMENTATION leaves it.
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query(
      `DO $$ BEGIN
         IF to_regclass('app.throttle_counters') IS NOT NULL THEN
           TRUNCATE app.throttle_counters;
         END IF;
       END $$`,
    );
  } finally {
    await client.end();
  }
}
