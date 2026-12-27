'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { usePagedList } from '@/hooks/use-paged-list';
import { useSessionClearRedirect } from '@/hooks/use-session-clear-redirect';
import type { UsePastWeeks } from '../types';
import { PastWeeksReadError, pastWeeksQueryOptions } from '../utils/past-weeks-query';

/** The past weeks through `usePagedList`, and the first week's end from its loaded first page. */
export function usePastWeeks(): UsePastWeeks {
  const redirectIfEnded = useSessionClearRedirect();
  const queryOptions = pastWeeksQueryOptions(redirectIfEnded);
  const { items, view, loadMore, retry, rootRef } = usePagedList({
    queryOptions,
    focusKey: 'past-weeks',
    isSessionEnded: (error) =>
      error instanceof PastWeeksReadError && error.kind === 'session_ended',
  });
  // Observes the list's query without fetching it, so there is no second request.
  const { data } = useInfiniteQuery({ ...queryOptions, enabled: false });
  const firstWeekEnd = data?.pages[0]?.firstWeekEnd ?? null;

  return { view, weeks: items, loadMore, retry, rootRef, firstWeekEnd };
}
