import type { LogOutOutcome } from '../types';

/** The session is gone after `204` and after a server error (the BFF clears the cookie first); never rejects. */
export async function postSignOut(): Promise<LogOutOutcome> {
  try {
    const response = await fetch('/api/auth/sign-out', { method: 'POST' });
    return response.status === 204 || response.status >= 500 ? 'signed-out' : 'failed';
  } catch {
    return 'failed';
  }
}
