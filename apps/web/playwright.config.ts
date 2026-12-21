import { defineConfig, devices } from '@playwright/test';
import { config } from 'dotenv';

config({ quiet: true });

const origin = process.env.APP_ORIGIN;
if (!origin) throw new Error('APP_ORIGIN is not set (apps/web/.env)');

export default defineConfig({
  testDir: './e2e',
  testMatch: '*.browser-spec.ts',
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: origin,
    ignoreHTTPSErrors: true,
    trace: 'off',
    video: 'off',
    screenshot: 'off',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
