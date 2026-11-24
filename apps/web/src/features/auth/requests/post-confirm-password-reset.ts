import type { ConfirmPasswordResetBody, ConfirmPasswordResetOutcome } from '../types';
import { toConfirmPasswordResetFailure } from '../utils/confirm-password-reset-outcome';

/** Returns failures as values, so `mutateAsync` never rejects; never logs, so nothing leaks. */
export async function postConfirmPasswordReset(
  body: ConfirmPasswordResetBody,
): Promise<ConfirmPasswordResetOutcome> {
  try {
    const response = await fetch('/api/auth/password-reset/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.status === 204) return { ok: true };
    const json: unknown = await response.json().catch(() => null);
    return { ok: false, ...toConfirmPasswordResetFailure(json) };
  } catch {
    return { ok: false, kind: 'unexpected' };
  }
}
