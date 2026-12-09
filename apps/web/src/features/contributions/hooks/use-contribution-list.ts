'use client';

import { usePagedList } from '@/hooks/use-paged-list';
import { useSessionClearRedirect } from '@/hooks/use-session-clear-redirect';
import type { UseContributionList } from '../types';
import {
  ContributionListReadError,
  contributionListQueryOptions,
} from '../utils/contribution-list-query';

/** The Contributions List of the current week, read through `usePagedList`. */
export function useContributionList(): UseContributionList {
  const redirectIfEnded = useSessionClearRedirect();
  const { items, ...list } = usePagedList({
    queryOptions: contributionListQueryOptions(redirectIfEnded),
    focusKey: JSON.stringify({}),
    isSessionEnded: (error) =>
      error instanceof ContributionListReadError && error.kind === 'session_ended',
  });
  return { ...list, contributions: items };
}
