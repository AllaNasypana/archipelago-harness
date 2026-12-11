import type { DeleteContributionOutcome } from '../types';
import { toDeleteContributionOutcome } from '../utils/to-delete-contribution-outcome';

/** Returns failures as values, so `mutateAsync` never rejects. */
export async function deleteRemoveContribution(
  id: string,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<DeleteContributionOutcome> {
  try {
    const response = await fetch(`/api/contributions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (response.status === 204) return { kind: 'deleted' };
    const json: unknown = await response.json().catch(() => null);
    if (response.status === 401) {
      return redirectIfEnded(json) ? { kind: 'session_ended' } : { kind: 'unexpected' };
    }
    return toDeleteContributionOutcome(json);
  } catch {
    return { kind: 'unexpected' };
  }
}
