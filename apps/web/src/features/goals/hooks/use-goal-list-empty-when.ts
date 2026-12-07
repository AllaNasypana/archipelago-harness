'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import type { GoalListFilters } from '../types';
import { goalListKeyFilters, sameGoalListFilters } from '../utils/goal-list-key-filters';
import { goalListQueryOptions } from '../utils/goal-list-query';

const NEVER_ENDED = () => false;

/**
 * Whether the empty block built for `filters` shows: the list key has the same filters and its first
 * page is loaded and empty. It observes the list's query without fetching it (`enabled: false`).
 */
export function useGoalListEmptyWhen(filters: GoalListFilters): boolean {
  const keyFilters = goalListKeyFilters(useSearchParams());
  const { data, isError } = useInfiniteQuery({
    ...goalListQueryOptions(keyFilters, NEVER_ENDED),
    enabled: false,
  });

  return sameGoalListFilters(filters, keyFilters) && !isError && data?.pages[0]?.items.length === 0;
}
