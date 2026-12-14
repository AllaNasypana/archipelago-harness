import { isRevision } from '@/lib/utils/is-revision';

/**
 * The Workspace revision from the BFF, or `null` on any failure: a poll never redirects, never
 * shows a toast and never logs (D-05-28).
 */
export async function getRevision(): Promise<string | null> {
  try {
    const response = await fetch('/api/workspace/revision', { cache: 'no-store' });
    if (response.status !== 200) return null;
    const body: unknown = await response.json();
    const revision =
      typeof body === 'object' && body !== null ? (body as Record<string, unknown>).revision : null;
    return isRevision(revision) ? revision : null;
  } catch {
    return null;
  }
}
