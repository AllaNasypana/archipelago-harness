import type { RestoreOutcome } from '../types';

/** Returns failures as values, so `mutateAsync` never rejects. The request has no body. */
export async function postRestoreProject(
  id: string,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<RestoreOutcome> {
  try {
    const response = await fetch(`/api/projects/${encodeURIComponent(id)}/restore`, {
      method: 'POST',
    });
    if (response.status === 200) return { kind: 'restored' };
    if (response.status === 401) {
      const json: unknown = await response.json().catch(() => null);
      return redirectIfEnded(json) ? { kind: 'session_ended' } : { kind: 'unexpected' };
    }
    return { kind: 'unexpected' };
  } catch {
    return { kind: 'unexpected' };
  }
}
