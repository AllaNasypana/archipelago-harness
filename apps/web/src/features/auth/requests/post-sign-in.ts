import type { SignInOutcome, SignInValues } from '../types';
import { toSignInFailure } from '../utils/sign-in-failure';

/** Returns failures as values, so `mutateAsync` never rejects. */
export async function postSignIn(values: SignInValues): Promise<SignInOutcome> {
  try {
    const response = await fetch('/api/auth/sign-in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    if (response.status === 204) return { ok: true };
    const body: unknown = await response.json().catch(() => null);
    const retryAfter = response.headers.get('Retry-After');
    return { ok: false, ...toSignInFailure(response.status, body, retryAfter) };
  } catch {
    return { ok: false, kind: 'unexpected' };
  }
}
