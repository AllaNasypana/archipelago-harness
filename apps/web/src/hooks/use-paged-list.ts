'use client';

import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useBackgroundFailure } from '@/hooks/use-background-failure';
import { useLoadMoreFocus } from '@/hooks/use-load-more-focus';
import type { LoadMoreState } from '@/types/load-more';
import type { PagedList, UsePagedListOptions } from '@/types/paged-list';

/**
 * A cursor-paged list read: first rows, Load More, the first-rows retry and the focus after the
 * last page. Rows of the previous filters stay (dimmed) until the new first page arrives; a
 * placeholder with no row is never Empty (D-04-19).
 */
export function usePagedList<
  T,
  TQueryKey extends readonly unknown[],
  TExtra extends object = object,
>({
  queryOptions,
  focusKey,
  isSessionEnded,
}: UsePagedListOptions<T, TQueryKey, TExtra>): PagedList<T> {
  const query = useInfiniteQuery({ ...queryOptions, placeholderData: keepPreviousData });
  const [isRetrying, setIsRetrying] = useState(false);
  const isBackgroundFailure = useBackgroundFailure(queryOptions.queryKey, query);

  const { data, error, isFetching } = query;
  const items = data?.pages.flatMap((page) => page.items) ?? [];
  /** From the data shown, so rows kept from the previous filters still offer Load More (blocked). */
  const hasMore = (data?.pages.at(-1)?.nextCursor ?? null) !== null;
  const hasEnded = isSessionEnded(error);
  const hasFailedNext = query.isFetchNextPageError && !hasEnded;
  const { rootRef, planFocus } = useLoadMoreFocus({
    key: focusKey,
    isFetching,
    hasMore,
    count: items.length,
  });

  function view(): PagedList<T>['view'] {
    if (query.isPending) return isRetrying ? 'error' : 'loading';
    if (query.isError) {
      if (hasEnded) return items.length > 0 ? 'rows' : 'loading';
      if (hasFailedNext) return 'rows';
      // The refetch of a return to the tab failed: the data shown stays (D-05-22).
      if (isBackgroundFailure) return items.length > 0 ? 'rows' : 'none';
      return 'error';
    }
    if (items.length > 0) return 'rows';
    return query.isPlaceholderData ? 'loading' : 'none';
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
    items: currentView === 'rows' ? items : [],
    isDimmed: query.isPlaceholderData,
    loadMore: currentView === 'rows' && hasMore ? { state: loadMoreState(), onActivate } : null,
    retry: { onRetry: () => void onRetry(), isPending: isRetrying },
    totalCount: currentView === 'rows' ? (data?.pages.at(-1)?.totalCount ?? null) : null,
    rootRef,
  };
}
