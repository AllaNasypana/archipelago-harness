import { infiniteQueryOptions } from '@tanstack/react-query';
import { GOAL_PROGRESS_EVENTS_QUERY_KEY } from '../constants';
import type { PagedListPage } from '@/types/paged-list';
import { getGoalProgressEventsPage } from '../requests/get-goal-progress-events-page';
import type { ProgressEvent } from '../types';

/** What a failed history read carries to the hook: the session ended, or anything else. */
export class GoalProgressEventsReadError extends Error {
  constructor(readonly kind: 'session_ended' | 'failed') {
    super(kind);
  }
}

/** The history prefix and the Goal id: a cursor is never part of the key (ADR-013). */
export function goalProgressEventsQueryKey(goalId: string) {
  return [...GOAL_PROGRESS_EVENTS_QUERY_KEY, goalId] as const;
}

export function goalProgressEventsQueryOptions(
  goalId: string,
  redirectIfEnded: (body: unknown) => boolean,
) {
  return infiniteQueryOptions({
    queryKey: goalProgressEventsQueryKey(goalId),
    initialPageParam: null as string | null,
    getNextPageParam: ({ nextCursor }: PagedListPage<ProgressEvent>) => nextCursor,
    queryFn: async ({ pageParam }): Promise<PagedListPage<ProgressEvent>> => {
      const outcome = await getGoalProgressEventsPage(goalId, pageParam, redirectIfEnded);
      if (outcome.kind !== 'page') throw new GoalProgressEventsReadError(outcome.kind);
      return outcome.page;
    },
  });
}
