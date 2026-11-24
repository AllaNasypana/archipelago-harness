import type { Locale } from '@/features/i18n';
import type { RegisterOutcome, RegisterValues } from '../types';
import { browserTimeZone } from '../utils/browser-time-zone';
import { toRegisterFailure } from '../utils/register-failure';

/** Returns failures as values, so `mutateAsync` never rejects. */
export async function postRegister(
  body: RegisterValues & { locale: Locale },
): Promise<RegisterOutcome> {
  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, timeZone: browserTimeZone() }),
    });
    if (response.status === 204) return { ok: true };
    const json: unknown = await response.json().catch(() => null);
    return { ok: false, ...toRegisterFailure(json, response.headers.get('Retry-After')) };
  } catch {
    return { ok: false, kind: 'unexpected' };
  }
}
