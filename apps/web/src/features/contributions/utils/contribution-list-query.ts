import { infiniteQueryOptions } from '@tanstack/react-query';
import { CONTRIBUTION_LIST_QUERY_KEY } from '../constants';
import { getContributionListPage } from '../requests/get-contribution-list-page';
import type { ContributionFilters, ContributionListPage } from '../types';
import { isDateRangeOrdered } from './is-date-range-ordered';

/** What a failed read of a Contributions List page carries to the hook: the session ended, or anything else. */
export class ContributionListReadError extends Error {
  constructor(readonly kind: 'session_ended' | 'failed') {
    super(kind);
  }
}

/** The list prefix and the parsed filters: a cursor is never part of the key (ADR-013). */
export function contributionListQueryKey(filters: ContributionFilters) {
  return [...CONTRIBUTION_LIST_QUERY_KEY, filters] as const;
}

/** A reversed range is never requested (D-04-02). */
export function contributionListQueryOptions(
  filters: ContributionFilters,
  redirectIfEnded: (body: unknown) => boolean,
) {
  return infiniteQueryOptions({
    queryKey: contributionListQueryKey(filters),
    enabled: isDateRangeOrdered(filters),
    initialPageParam: null as string | null,
    getNextPageParam: ({ nextCursor }: ContributionListPage) => nextCursor,
    queryFn: async ({ pageParam }): Promise<ContributionListPage> => {
      const outcome = await getContributionListPage(filters, pageParam, redirectIfEnded);
      if (outcome.kind !== 'page') throw new ContributionListReadError(outcome.kind);
      return outcome.page;
    },
  });
}
