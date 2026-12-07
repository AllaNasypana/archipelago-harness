'use client';

import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useLoadMoreFocus } from '@/hooks/use-load-more-focus';
import { useSessionClearRedirect } from '@/hooks/use-session-clear-redirect';
import type { LoadMoreState } from '@/types/load-more';
import type { UseGoalList } from '../types';
import { goalListKeyFilters } from '../utils/goal-list-key-filters';
import { GoalListReadError, goalListQueryOptions } from '../utils/goal-list-query';

/**
 * The Goals List of the URL: first rows, Load More, the first-rows retry and the focus after the
 * last page. Rows of the previous filters stay (dimmed) until the new first page arrives (AC-3).
 */
export function useGoalList(): UseGoalList {
  const filters = goalListKeyFilters(useSearchParams());
  const redirectIfEnded = useSessionClearRedirect();
  const query = useInfiniteQuery({
    ...goalListQueryOptions(filters, redirectIfEnded),
    placeholderData: keepPreviousData,
  });
  const [isRetrying, setIsRetrying] = useState(false);

  const { data, error, isFetching } = query;
  const goals = data?.pages.flatMap((page) => page.items) ?? [];
  /** From the data shown, so rows kept from the previous filters still offer Load More (blocked). */
  const hasMore = (data?.pages.at(-1)?.nextCursor ?? null) !== null;
  const key = JSON.stringify(filters);
  const { rootRef, planFocus } = useLoadMoreFocus({
    key,
    isFetching,
    hasMore,
    count: goals.length,
  });
  const hasEnded = error instanceof GoalListReadError && error.kind === 'session_ended';
  const hasFailedNext = query.isFetchNextPageError && !hasEnded;

  function view(): UseGoalList['view'] {
    if (query.isPending) return isRetrying ? 'error' : 'loading';
    if (query.isError) {
      if (hasEnded) return data ? 'rows' : 'loading';
      return hasFailedNext ? 'rows' : 'error';
    }
    return goals.length > 0 ? 'rows' : 'none';
  }

  function loadMoreState(): LoadMoreState {
    if (hasEnded || query.isFetchingNextPage) return 'pending';
    if (hasFailedNext) return 'failed';
    return isFetching || query.isPlaceholderData ? 'blocked' : 'idle';
  }

  function onActivate() {
    const state = loadMoreState();
    if (state !== 'idle' && state !== 'failed') return;
    planFocus();
    void query.fetchNextPage();
  }

  async function onRetry() {
    setIsRetrying(true);
    try {
      await query.refetch();
    } finally {
      setIsRetrying(false);
    }
  }

  const currentView = view();
  return {
    view: currentView,
    goals: currentView === 'rows' ? goals : [],
    filters,
    isDimmed: query.isPlaceholderData,
    loadMore: currentView === 'rows' && hasMore ? { state: loadMoreState(), onActivate } : null,
    retry: { onRetry: () => void onRetry(), isPending: isRetrying },
    rootRef,
  };
}
