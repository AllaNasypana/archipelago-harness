import { CONTRIBUTION_LATEST_QUERY_KEY } from '../constants';
import { getLatestContributions } from '../requests/get-latest-contributions';
import type { DeleteRowSource, LatestContributionsOutcome } from '../types';

export function latestContributionsQueryKey(filters: DeleteRowSource) {
  return [...CONTRIBUTION_LATEST_QUERY_KEY, filters] as const;
}

/**
 * A failed read is data, so the section Error survives a refetch; only the end of the session is
 * an error (as `contributionTotalQueryOptions`).
 */
export function latestContributionsQueryOptions(
  filters: DeleteRowSource,
  redirectIfEnded: (body: unknown) => boolean,
) {
  return {
    queryKey: latestContributionsQueryKey(filters),
    queryFn: async (): Promise<LatestContributionsOutcome> => {
      const outcome = await getLatestContributions(filters, redirectIfEnded);
      if (outcome.kind === 'session_ended') throw new Error('session_ended');
      return outcome;
    },
  };
}
