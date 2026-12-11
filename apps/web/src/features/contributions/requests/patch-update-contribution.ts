import type { UpdateContributionBody, UpdateContributionOutcome } from '../types';
import { toUpdateContributionOutcome } from '../utils/to-update-contribution-outcome';

/** Returns failures as values, so `mutateAsync` never rejects. */
export async function patchUpdateContribution(
  id: string,
  body: UpdateContributionBody,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<UpdateContributionOutcome> {
  try {
    const response = await fetch(`/api/contributions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.status === 200) return { kind: 'updated' };
    const json: unknown = await response.json().catch(() => null);
    if (response.status === 401) {
      return redirectIfEnded(json) ? { kind: 'session_ended' } : { kind: 'unexpected' };
    }
    return toUpdateContributionOutcome(json);
  } catch {
    return { kind: 'unexpected' };
  }
}
