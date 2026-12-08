'use client';

import { useSearchParams } from 'next/navigation';
import { usePagedList } from '@/hooks/use-paged-list';
import { useSessionClearRedirect } from '@/hooks/use-session-clear-redirect';
import type { UseGoalList } from '../types';
import { goalListKeyFilters } from '../utils/goal-list-key-filters';
import { GoalListReadError, goalListQueryOptions } from '../utils/goal-list-query';

/** The Goals List of the URL, read through `usePagedList` (AC-3: previous rows stay, dimmed). */
export function useGoalList(): UseGoalList {
  const filters = goalListKeyFilters(useSearchParams());
  const redirectIfEnded = useSessionClearRedirect();
  const { items, ...list } = usePagedList({
    queryOptions: goalListQueryOptions(filters, redirectIfEnded),
    focusKey: JSON.stringify(filters),
    isSessionEnded: (error) => error instanceof GoalListReadError && error.kind === 'session_ended',
  });
  return { ...list, goals: items, filters };
}
