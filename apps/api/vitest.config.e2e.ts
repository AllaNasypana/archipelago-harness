import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';
import { testDatabaseUrl } from './test/support/test-database-url.js';

config({ quiet: true });

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // AppModule and its outbox poller run against `archipelago_test` (derived from DATABASE_URL);
    // needs `pnpm db:up` and apps/api/.env.
    env: {
      DATABASE_URL: testDatabaseUrl(process.env),
      // Test-only value (not a secret), so the tests do not depend on a developer's .env.
      JWT_ACCESS_SECRET:
        process.env.JWT_ACCESS_SECRET ??
        'test-only-jwt-secret-0123456789-abcdefghijklmnop',
      THROTTLE_KEY_SECRET:
        process.env.THROTTLE_KEY_SECRET ??
        'test-only-throttle-secret-0123456789-abcdefgh',
      WEB_BASE_URL: process.env.WEB_BASE_URL ?? 'http://localhost:3000',
      // Test-only Google values (US-01-16-api); the tests never reach Google.
      GOOGLE_CLIENT_ID:
        process.env.GOOGLE_CLIENT_ID ??
        'test-client-id.apps.googleusercontent.com',
      GOOGLE_CLIENT_SECRET:
        process.env.GOOGLE_CLIENT_SECRET ?? 'test-only-google-secret',
      GOOGLE_REDIRECT_URI:
        process.env.GOOGLE_REDIRECT_URI ??
        'http://localhost:3000/api/auth/google/callback',
    },
    globalSetup: ['./test/support/test-database.global-setup.ts'],
    setupFiles: ['dotenv/config', './test/support/test-database.setup.ts'],
    // Throttle counters are cleared whole between files, so files must not overlap.
    fileParallelism: false,
  },
});
