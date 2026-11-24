/** Fails fast at server start when the configuration is wrong (never at import, so `next build` needs no `.env`). */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { parseDatabaseConfig } = await import('@/lib/db/database-config');
  const { parseAppOrigin } = await import('@/lib/auth/app-origin');
  const { parseApiBaseUrl } = await import('@/lib/api/config');
  const { parseGoogleConfig } = await import('@/lib/auth/google-config');
  parseDatabaseConfig(process.env);
  parseAppOrigin(process.env);
  parseApiBaseUrl(process.env);
  parseGoogleConfig(process.env);
}
