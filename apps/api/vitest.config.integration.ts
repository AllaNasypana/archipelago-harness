import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';
import { testDatabaseUrl } from './test/support/test-database-url.js';

config({ quiet: true });

// Integration tests (`*.int-spec.ts`) need `pnpm db:up` and apps/api/.env. They run against
// `archipelago_test`, derived from DATABASE_URL, never the dev database.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.int-spec.ts'],
    env: { DATABASE_URL: testDatabaseUrl(process.env) },
    globalSetup: ['./test/support/test-database.global-setup.ts'],
    setupFiles: ['dotenv/config', './test/support/test-database.setup.ts'],
    fileParallelism: false,
  },
});
