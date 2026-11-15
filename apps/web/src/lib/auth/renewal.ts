import 'server-only';

export const RENEW_BEFORE_MS = 30_000;

/** An unknown expiry (a session created before the column existed) is renewed on first use. */
export function needsRenewal(accessTokenExpiresAt: Date | null, now: Date): boolean {
  return (
    accessTokenExpiresAt === null ||
    accessTokenExpiresAt.getTime() - now.getTime() < RENEW_BEFORE_MS
  );
}
