'use client';

import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useLoadMoreFocus } from '@/hooks/use-load-more-focus';
import { useSessionClearRedirect } from '@/hooks/use-session-clear-redirect';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import type { LoadMoreState } from '@/types/load-more';
import { projectListFilterSchema } from '../schemas/project-list-filter-schema';
import type { UseProjectList } from '../types';
import { ProjectListReadError, projectListQueryOptions } from '../utils/project-list-query';

/**
 * The Projects List of the URL: first rows, Load More, the first-rows retry and the focus after the
 * last page. Rows of the previous status stay (dimmed) until the new first page arrives (AC-3); a
 * placeholder with no row is never Empty (AC-3).
 */
export function useProjectList(): UseProjectList {
  const { status } = projectListFilterSchema.parse(searchParamsRecord(useSearchParams()));
  const redirectIfEnded = useSessionClearRedirect();
  const query = useInfiniteQuery({
    ...projectListQueryOptions(status, redirectIfEnded),
    placeholderData: keepPreviousData,
  });
  const [isRetrying, setIsRetrying] = useState(false);

  const { data, error, isFetching } = query;
  const projects = data?.pages.flatMap((page) => page.items) ?? [];
  /** From the data shown, so rows kept from the previous status still offer Load More (blocked). */
  const hasMore = (data?.pages.at(-1)?.nextCursor ?? null) !== null;
  const hasEnded = error instanceof ProjectListReadError && error.kind === 'session_ended';
  const hasFailedNext = query.isFetchNextPageError && !hasEnded;
  const { rootRef, planFocus } = useLoadMoreFocus({
    key: status,
    isFetching,
    hasMore,
    count: projects.length,
  });

  function view(): UseProjectList['view'] {
    if (query.isPending) return isRetrying ? 'error' : 'loading';
    if (query.isError) {
      if (hasEnded) return projects.length > 0 ? 'rows' : 'loading';
      return hasFailedNext ? 'rows' : 'error';
    }
    if (projects.length > 0) return 'rows';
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
    projects: currentView === 'rows' ? projects : [],
    status,
    isDimmed: query.isPlaceholderData,
    loadMore: currentView === 'rows' && hasMore ? { state: loadMoreState(), onActivate } : null,
    retry: { onRetry: () => void onRetry(), isPending: isRetrying },
    rootRef,
  };
}
