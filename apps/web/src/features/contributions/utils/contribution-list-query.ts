import { infiniteQueryOptions } from '@tanstack/react-query';
import { CONTRIBUTION_LIST_QUERY_KEY } from '../constants';
import { getContributionListPage } from '../requests/get-contribution-list-page';
import type { ContributionListPage } from '../types';

/** What a failed read of a Contributions List page carries to the hook: the session ended, or anything else. */
export class ContributionListReadError extends Error {
  constructor(readonly kind: 'session_ended' | 'failed') {
    super(kind);
  }
}

/** The list prefix and the fixed empty filters: a cursor is never part of the key (ADR-013). */
export function contributionListQueryKey() {
  return [...CONTRIBUTION_LIST_QUERY_KEY, {}] as const;
}

export function contributionListQueryOptions(redirectIfEnded: (body: unknown) => boolean) {
  return infiniteQueryOptions({
    queryKey: contributionListQueryKey(),
    initialPageParam: null as string | null,
    getNextPageParam: ({ nextCursor }: ContributionListPage) => nextCursor,
    queryFn: async ({ pageParam }): Promise<ContributionListPage> => {
      const outcome = await getContributionListPage(pageParam, redirectIfEnded);
      if (outcome.kind !== 'page') throw new ContributionListReadError(outcome.kind);
      return outcome.page;
    },
  });
}
