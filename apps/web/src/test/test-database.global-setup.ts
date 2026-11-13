import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { testDatabaseUrl } from './test-database-url';

/** Creates (first run) and migrates `archipelago_bff_test` as `bff_user`; the dev database is never touched. */
export default function setup(): void {
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    cwd: fileURLToPath(new URL('../../', import.meta.url)),
    env: { ...process.env, DATABASE_URL: testDatabaseUrl(process.env) },
    stdio: 'inherit',
  });
}
