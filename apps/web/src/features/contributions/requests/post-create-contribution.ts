import type { CreateContributionBody, CreateContributionOutcome } from '../types';
import { toSavedContribution } from '../utils/to-saved-contribution';
import { toCreateContributionOutcome } from '../utils/to-create-contribution-outcome';

/** Returns failures as values, so `mutateAsync` never rejects. */
export async function postCreateContribution(
  body: CreateContributionBody,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<CreateContributionOutcome> {
  try {
    const response = await fetch('/api/contributions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json: unknown = await response.json().catch(() => null);
    if (response.status === 201 || response.status === 200) {
      return { kind: 'created', saved: toSavedContribution(json) };
    }
    if (response.status === 401) {
      return redirectIfEnded(json) ? { kind: 'session_ended' } : { kind: 'unexpected' };
    }
    return toCreateContributionOutcome(json);
  } catch {
    return { kind: 'unexpected' };
  }
}
