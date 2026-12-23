'use client';

import { useSearchParams } from 'next/navigation';
import { useI18n } from '@/features/i18n';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { DASHBOARD_PERIODS } from '../constants';
import { dashboardQuerySchema } from '../schemas/dashboard-query-schema';
import type { PeriodPill } from '../types';
import { dashboardHref } from '../utils/dashboard-href';

/** The two pill links; the selected one follows the URL, parsed like the gates. */
export function usePeriodPills(): PeriodPill[] {
  const { locale } = useI18n();
  const { period } = dashboardQuerySchema.parse(searchParamsRecord(useSearchParams()));
  return DASHBOARD_PERIODS.map((value) => ({
    value,
    href: dashboardHref(locale, value),
    selected: value === (period ?? 'current'),
  }));
}
