import type { PasswordResetOutcome } from '../types';
import { toPasswordResetFailure } from '../utils/password-reset-outcome';

/** Returns failures as values, so `mutateAsync` never rejects. */
export async function postPasswordReset(values: {
  email: string;
  locale: string;
}): Promise<PasswordResetOutcome> {
  try {
    const response = await fetch('/api/auth/password-reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    if (response.status === 204) return { ok: true };
    const body: unknown = await response.json().catch(() => null);
    return { ok: false, ...toPasswordResetFailure(body, response.headers.get('Retry-After')) };
  } catch {
    return { ok: false, kind: 'unexpected' };
  }
}
