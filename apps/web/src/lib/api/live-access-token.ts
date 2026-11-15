import 'server-only';
import { needsRenewal } from '@/lib/auth/renewal';
import { getSessionCredentials, renewSessionCredentials } from '@/lib/auth/session';
import { SESSION_MISSING_CODE } from '@/lib/utils/session-ended';
import { unexpectedFailure } from './errors';
import { refreshSession } from './refresh-session';
import type { Result } from './types';

const sessionMissing: Result<never> = {
  ok: false,
  status: 401,
  error: { code: SESSION_MISSING_CODE },
};
const localSessionExpired: Result<never> = {
  ok: false,
  status: 401,
  error: { code: 'session_expired' },
};

/**
 * The one credential source for authenticated NestJS calls: renews the access token when it is
 * about to expire. A storage failure is an outage, not a session end.
 */
export async function getLiveAccessToken(now?: Date): Promise<Result<string>> {
  const lookup = await getSessionCredentials(now);
  if (lookup.state === 'absent') return sessionMissing;
  if (lookup.state === 'ended') return localSessionExpired;

  const { credentials } = lookup;
  // Read the clock only after the cookie read: a prerender rejects `new Date()` before dynamic data.
  const at = now ?? new Date();
  if (!needsRenewal(credentials.accessTokenExpiresAt, at)) {
    return { ok: true, data: credentials.accessToken };
  }

  try {
    const renewed = await renewSessionCredentials(refreshSession, at);
    if (renewed === null) return localSessionExpired;
    return renewed.ok ? { ok: true, data: renewed.data.accessToken } : renewed;
  } catch {
    return unexpectedFailure;
  }
}
