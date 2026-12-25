'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { UPDATED_LINE_MS } from '../constants';
import { dashboardQuerySchema } from '../schemas/dashboard-query-schema';
import {
  endUpdatedLine,
  getUpdatedLine,
  showDashboard,
  subscribeDashboardReads,
} from '../utils/dashboard-read-store';

/** Tells the store where the page is, and says whether the line Updated is shown. */
export function useUpdatedNotice(): boolean {
  const { bfcacheId } = useRouter();
  const { period } = dashboardQuerySchema.parse(searchParamsRecord(useSearchParams()));
  const shownPeriod = period ?? 'current';
  const line = useSyncExternalStore(subscribeDashboardReads, getUpdatedLine, () => null);

  // A layout effect: the entry is named before any read is reported.
  useLayoutEffect(() => showDashboard(bfcacheId, shownPeriod), [bfcacheId, shownPeriod]);
  useEffect(() => {
    if (line === null) return;
    const timer = setTimeout(() => endUpdatedLine(line), UPDATED_LINE_MS);
    return () => clearTimeout(timer);
  }, [line]);

  return line !== null;
}
