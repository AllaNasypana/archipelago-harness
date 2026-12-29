import type { LogOutOutcome } from '../types';

/** The session is gone after `204` and after a server error (the BFF clears the cookie first); never rejects. */
export async function postSignOut(): Promise<LogOutOutcome> {
  try {
    // `keepalive`: a closing page sends it while it still waits for the running saves.
    const response = await fetch('/api/auth/sign-out', { method: 'POST', keepalive: true });
    return response.status === 204 || response.status >= 500 ? 'signed-out' : 'failed';
  } catch {
    return 'failed';
  }
}
