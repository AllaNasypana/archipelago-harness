'use client';

import { useSearchParams } from 'next/navigation';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { contributionFiltersSchema } from '../schemas/contribution-filters-schema';
import type { ContributionFilters } from '../types';

/** The filters of the list the page shows, parsed from the URL the way the page parses them. */
export function useUrlContributionFilters(): ContributionFilters {
  return contributionFiltersSchema.parse(searchParamsRecord(useSearchParams()));
}
