'use client';

import { useSearchParams } from 'next/navigation';
import { usePagedList } from '@/hooks/use-paged-list';
import { useSessionClearRedirect } from '@/hooks/use-session-clear-redirect';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { projectListFilterSchema } from '../schemas/project-list-filter-schema';
import type { UseProjectList } from '../types';
import { ProjectListReadError, projectListQueryOptions } from '../utils/project-list-query';

/** The Projects List of the URL, read through `usePagedList` (AC-3: previous rows stay, dimmed). */
export function useProjectList(): UseProjectList {
  const { status } = projectListFilterSchema.parse(searchParamsRecord(useSearchParams()));
  const redirectIfEnded = useSessionClearRedirect();
  const { items, ...list } = usePagedList({
    queryOptions: projectListQueryOptions(status, redirectIfEnded),
    focusKey: status,
    isSessionEnded: (error) =>
      error instanceof ProjectListReadError && error.kind === 'session_ended',
  });
  return { ...list, projects: items, status };
}
