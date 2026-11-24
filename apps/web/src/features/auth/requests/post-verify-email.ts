import type { VerifyOutcome } from '../types';
import { verifyOutcome } from '../utils/verify-outcome';

/** One same-origin POST; never rejects and never logs, so the token stays out of every log. */
export async function postVerifyEmail(token: string): Promise<VerifyOutcome> {
  try {
    const response = await fetch('/api/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    const body: unknown = response.status === 204 ? null : await response.json().catch(() => null);
    return verifyOutcome(response.status, body);
  } catch {
    return 'server_error';
  }
}
