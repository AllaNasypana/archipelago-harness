'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useBackgroundFailure } from '@/hooks/use-background-failure';
import type { GoalListFilters } from '../types';
import { goalListKeyFilters, sameGoalListFilters } from '../utils/goal-list-key-filters';
import { goalListQueryOptions } from '../utils/goal-list-query';

const NEVER_ENDED = () => false;

/**
 * Whether the empty block built for `filters` shows: the list key has the same filters and its first
 * page is loaded and empty, also when the refetch of a return to the tab failed (D-05-22). It
 * observes the list's query without fetching it (`enabled: false`).
 */
export function useGoalListEmptyWhen(filters: GoalListFilters): boolean {
  const keyFilters = goalListKeyFilters(useSearchParams());
  const queryOptions = goalListQueryOptions(keyFilters, NEVER_ENDED);
  const query = useInfiniteQuery({ ...queryOptions, enabled: false });
  const isBackgroundFailure = useBackgroundFailure(queryOptions.queryKey, query);

  return (
    sameGoalListFilters(filters, keyFilters) &&
    (!query.isError || isBackgroundFailure) &&
    query.data?.pages[0]?.items.length === 0
  );
}
