import { infiniteQueryOptions } from '@tanstack/react-query';
import { PAST_WEEKS_QUERY_KEY } from '../constants';
import { getPastWeeksPage } from '../requests/get-past-weeks-page';
import type { PastWeekPage } from '../types';

/** What a failed read of past weeks carries to the hook: the session ended, or anything else. */
export class PastWeeksReadError extends Error {
  constructor(readonly kind: 'session_ended' | 'failed') {
    super(kind);
  }
}

export function pastWeeksQueryOptions(redirectIfEnded: (body: unknown) => boolean) {
  return infiniteQueryOptions({
    queryKey: PAST_WEEKS_QUERY_KEY,
    initialPageParam: null as string | null,
    getNextPageParam: ({ nextCursor }: PastWeekPage) => nextCursor,
    queryFn: async ({ pageParam }): Promise<PastWeekPage> => {
      const outcome = await getPastWeeksPage(pageParam, redirectIfEnded);
      if (outcome.kind !== 'page') throw new PastWeeksReadError(outcome.kind);
      return outcome.page;
    },
  });
}
