'use client';

import { useSearchParams } from 'next/navigation';
import { usePagedList } from '@/hooks/use-paged-list';
import { useSessionClearRedirect } from '@/hooks/use-session-clear-redirect';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { contributionFiltersSchema } from '../schemas/contribution-filters-schema';
import type { UseContributionList } from '../types';
import { hasContributionFilters } from '../utils/contribution-filters';
import { isDateRangeOrdered } from '../utils/is-date-range-ordered';
import {
  ContributionListReadError,
  contributionListQueryOptions,
} from '../utils/contribution-list-query';

/** The Contributions List of the URL's filters, read through `usePagedList`. */
export function useContributionList(): UseContributionList {
  const redirectIfEnded = useSessionClearRedirect();
  const filters = contributionFiltersSchema.parse(searchParamsRecord(useSearchParams()));
  const { items, ...list } = usePagedList({
    queryOptions: contributionListQueryOptions(filters, redirectIfEnded),
    focusKey: JSON.stringify(filters),
    isSessionEnded: (error) =>
      error instanceof ContributionListReadError && error.kind === 'session_ended',
  });
  return {
    ...list,
    contributions: items,
    filters,
    hasFilters: hasContributionFilters(filters),
    isRangeInvalid: !isDateRangeOrdered(filters),
  };
}
