'use client';

import { useSearchParams } from 'next/navigation';
import { useI18n } from '@/features/i18n';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { PROJECT_STATUS_FILTERS } from '../constants';
import { projectListFilterSchema } from '../schemas/project-list-filter-schema';
import type { ProjectStatusFilter, StatusPill } from '../types';
import { projectListHref } from '../utils/project-list-href';

/** The selected status from the URL (parsed like the list gate) and the three pill links. */
export function useProjectStatusFilter(): { status: ProjectStatusFilter; pills: StatusPill[] } {
  const { locale } = useI18n();
  const { status } = projectListFilterSchema.parse(searchParamsRecord(useSearchParams()));
  const pills = PROJECT_STATUS_FILTERS.map((value) => ({
    value,
    href: projectListHref(locale, value),
    selected: value === status,
  }));
  return { status, pills };
}
