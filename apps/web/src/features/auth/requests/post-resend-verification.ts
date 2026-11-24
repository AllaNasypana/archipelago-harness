import type { Locale } from '@/features/i18n';
import type { ResendOutcome } from '../types';
import { toResendOutcome } from '../utils/resend-outcome';

/** Returns failures as values, so `mutateAsync` never rejects. */
export async function postResendVerification(
  locale: Locale,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<ResendOutcome> {
  try {
    const response = await fetch('/api/account/verification-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ locale }),
    });
    if (response.status === 204) return { kind: 'sent' };
    const body: unknown = await response.json().catch(() => null);
    if (response.status === 401) {
      return redirectIfEnded(body) ? { kind: 'session_ended' } : { kind: 'unexpected' };
    }
    return toResendOutcome(body, response.headers.get('Retry-After'));
  } catch {
    return { kind: 'unexpected' };
  }
}
