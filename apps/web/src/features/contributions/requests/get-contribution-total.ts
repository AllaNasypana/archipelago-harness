import type { ContributionFilters, ContributionTotal, ContributionTotalOutcome } from '../types';
import { contributionFilterParams } from '../utils/contribution-filters';

function toTotal(body: unknown): ContributionTotal | null {
  if (typeof body !== 'object' || body === null) return null;
  const { totalMinutes, count } = body as Record<string, unknown>;
  return typeof totalMinutes === 'number' && typeof count === 'number'
    ? { totalMinutes, count }
    : null;
}

/**
 * The total time of the matching Contributions from the same-origin BFF; the failure is a value
 * and nothing is retried (D-03-42).
 */
export async function getContributionTotal(
  filters: ContributionFilters & { excludeId?: string },
  redirectIfEnded: (body: unknown) => boolean,
): Promise<ContributionTotalOutcome> {
  try {
    const params = contributionFilterParams(filters);
    if (filters.excludeId) params.set('excludeId', filters.excludeId);
    const query = params.toString();
    const response = await fetch(`/api/contributions/total${query ? `?${query}` : ''}`);
    const body: unknown = await response.json().catch(() => null);
    if (response.status === 200) {
      const total = toTotal(body);
      return total ? { kind: 'total', total } : { kind: 'failed' };
    }
    if (response.status === 401 && redirectIfEnded(body)) return { kind: 'session_ended' };
    return { kind: 'failed' };
  } catch {
    return { kind: 'failed' };
  }
}
