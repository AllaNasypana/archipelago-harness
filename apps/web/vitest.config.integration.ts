import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';
import { testDatabaseUrl } from './src/test/test-database-url';

// Integration tests (`*.int-spec.ts`) need `pnpm db:up` and apps/web/.env. They run against
// `archipelago_bff_test`, derived from DATABASE_URL, never the dev database.
config({ quiet: true });
const env = process.env;

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: [
      {
        find: /^server-only$/,
        replacement: new URL('./src/test/server-only.ts', import.meta.url).pathname,
      },
    ],
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.int-spec.ts'],
    env: {
      DATABASE_URL: testDatabaseUrl(env),
      APP_ORIGIN: env.APP_ORIGIN ?? 'http://localhost:3000',
      API_BASE_URL: env.API_BASE_URL ?? 'http://localhost:3001',
    },
    globalSetup: ['./src/test/test-database.global-setup.ts'],
    setupFiles: ['./src/test/test-database.setup.ts'],
    fileParallelism: false,
  },
});
