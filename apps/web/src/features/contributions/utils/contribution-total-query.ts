import { CONTRIBUTION_TOTAL_QUERY_KEY } from '../constants';
import { getContributionTotal } from '../requests/get-contribution-total';
import type { ContributionFilters, ContributionTotalOutcome } from '../types';
import { isDateRangeOrdered } from './is-date-range-ordered';

/** The total prefix and the parsed filters (CON-AC-39). */
export function contributionTotalQueryKey(filters: ContributionFilters) {
  return [...CONTRIBUTION_TOTAL_QUERY_KEY, filters] as const;
}

/**
 * A failed read is data, so "Total unavailable" survives a refetch; only the end of the session
 * is an error. A reversed range is never requested (D-04-02).
 */
export function contributionTotalQueryOptions(
  filters: ContributionFilters,
  redirectIfEnded: (body: unknown) => boolean,
) {
  return {
    queryKey: contributionTotalQueryKey(filters),
    enabled: isDateRangeOrdered(filters),
    queryFn: async (): Promise<ContributionTotalOutcome> => {
      const outcome = await getContributionTotal(filters, redirectIfEnded);
      if (outcome.kind === 'session_ended') throw new Error('session_ended');
      return outcome;
    },
  };
}
