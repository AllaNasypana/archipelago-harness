import { infiniteQueryOptions } from '@tanstack/react-query';
import { GOAL_LIST_QUERY_KEY } from '@/lib/utils/goal-list-query-key';
import { getGoalListPage } from '../requests/get-goal-list-page';
import type { GoalListFilters, GoalListPage } from '../types';

/** What a failed read of a Goals List page carries to the hook: the session ended, or anything else. */
export class GoalListReadError extends Error {
  constructor(readonly kind: 'session_ended' | 'failed') {
    super(kind);
  }
}

/** The list prefix and the schema-parsed URL filters: a cursor is never part of the key (GOAL-AC-19). */
export function goalListQueryKey(filters: GoalListFilters) {
  return [...GOAL_LIST_QUERY_KEY, filters] as const;
}

export function goalListQueryOptions(
  filters: GoalListFilters,
  redirectIfEnded: (body: unknown) => boolean,
) {
  return infiniteQueryOptions({
    queryKey: goalListQueryKey(filters),
    initialPageParam: null as string | null,
    getNextPageParam: ({ nextCursor }: GoalListPage) => nextCursor,
    queryFn: async ({ pageParam }): Promise<GoalListPage> => {
      const outcome = await getGoalListPage(filters, pageParam, redirectIfEnded);
      if (outcome.kind !== 'page') throw new GoalListReadError(outcome.kind);
      return outcome.page;
    },
  });
}
