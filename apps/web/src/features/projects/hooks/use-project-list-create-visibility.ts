'use client';

import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useSessionClearRedirect } from '@/hooks/use-session-clear-redirect';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { projectListFilterSchema } from '../schemas/project-list-filter-schema';
import { ProjectListReadError, projectListQueryOptions } from '../utils/project-list-query';

/**
 * Whether the header Create Project shows (D-03-45). It observes the list's own query without
 * fetching it (`enabled: false`); placeholder data of another status never decides emptiness.
 */
export function useProjectListCreateVisibility(): boolean {
  const { status } = projectListFilterSchema.parse(searchParamsRecord(useSearchParams()));
  const redirectIfEnded = useSessionClearRedirect();
  const { data, error, isPlaceholderData } = useInfiniteQuery({
    ...projectListQueryOptions(status, redirectIfEnded),
    enabled: false,
    placeholderData: keepPreviousData,
  });

  if (!data && !error) return false;
  if (error instanceof ProjectListReadError && error.kind === 'session_ended') return false;
  const isOwnEmpty = !isPlaceholderData && data?.pages[0]?.items.length === 0;
  return !(isOwnEmpty && status !== 'archived');
}
