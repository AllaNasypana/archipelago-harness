import 'server-only';
import { needsRenewal } from '@/lib/auth/renewal';
import { getSessionCredentials, renewSessionCredentials } from '@/lib/auth/session';
import { sessionExpiredFailure, sessionMissingFailure, unexpectedFailure } from './errors';
import { refreshSession } from './refresh-session';
import type { Result } from './types';

/**
 * The access token for a background read: never renewed, because a renewal counts as user activity
 * and would keep an idle session alive (SES-02). `null` once the token is due for renewal.
 */
export async function getUnrenewedAccessToken(now?: Date): Promise<Result<string | null>> {
  const lookup = await getSessionCredentials(now);
  if (lookup.state === 'absent') return sessionMissingFailure;
  if (lookup.state === 'ended') return sessionExpiredFailure;

  const { accessToken, accessTokenExpiresAt } = lookup.credentials;
  const isDue = needsRenewal(accessTokenExpiresAt, now ?? new Date());
  return { ok: true, data: isDue ? null : accessToken };
}

/**
 * The credential source for NestJS calls a user causes: renews the access token when it is
 * about to expire. A storage failure is an outage, not a session end.
 */
export async function getLiveAccessToken(now?: Date): Promise<Result<string>> {
  const lookup = await getSessionCredentials(now);
  if (lookup.state === 'absent') return sessionMissingFailure;
  if (lookup.state === 'ended') return sessionExpiredFailure;

  const { credentials } = lookup;
  // Read the clock only after the cookie read: a prerender rejects `new Date()` before dynamic data.
  const at = now ?? new Date();
  if (!needsRenewal(credentials.accessTokenExpiresAt, at)) {
    return { ok: true, data: credentials.accessToken };
  }

  try {
    const renewed = await renewSessionCredentials(refreshSession, at);
    if (renewed === null) return sessionExpiredFailure;
    return renewed.ok ? { ok: true, data: renewed.data.accessToken } : renewed;
  } catch {
    return unexpectedFailure;
  }
}
