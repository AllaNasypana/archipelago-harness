import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Resolves the `@/*` alias from tsconfig.json (Vite 8 option). `server-only` throws outside the
  // `react-server` condition, so tests resolve it to an empty module (plan D8).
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
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.spec.{ts,tsx}', 'next.config.spec.ts'],
  },
});
