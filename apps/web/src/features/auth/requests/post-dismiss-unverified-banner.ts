import type { DismissOutcome } from '../types';

/** Never rejects: a failed request, a throw and an unreadable answer are all `failed` (§10a). */
export async function postDismissUnverifiedBanner(
  redirectIfEnded: (body: unknown) => boolean,
): Promise<DismissOutcome> {
  try {
    const response = await fetch('/api/auth/dismiss-unverified-banner', { method: 'POST' });
    if (response.status === 204) return 'dismissed';
    if (response.status !== 401) return 'failed';
    const body: unknown = await response.json();
    return redirectIfEnded(body) ? 'session-ended' : 'failed';
  } catch {
    return 'failed';
  }
}
