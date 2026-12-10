'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { formatCalendarDate, formatMessage, useI18n, type Locale } from '@/features/i18n';
import { useFormDialogValue } from '@/hooks/use-form-dialog-value';
import type { Today } from '@/lib/api/get-today';
import { isModifiedClick } from '@/lib/utils/is-modified-click';
import { markFilterFocus } from '@/lib/utils/pending-filter-focus';
import { restoreFocus } from '@/lib/utils/restore-focus';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { contributionFiltersSchema } from '../schemas/contribution-filters-schema';
import type { ContributionSavedLineView } from '../types';
import { savedOutsideReason } from '../utils/saved-outside-reason';
import { savedWeekHref } from '../utils/saved-week-href';
import { useSavedContribution } from './use-saved-contribution';

/**
 * The line for the last saved entry when the list as shown does not hold it. It belongs to the
 * URL it was saved on: any other search or pathname removes it for good (AC-5).
 */
export function useContributionSavedLine(
  locale: Locale,
  currentWeek: Today | null,
): ContributionSavedLineView | null {
  const { messages } = useI18n();
  const { stamp, clear } = useSavedContribution();
  const { openerRef } = useFormDialogValue();
  const params = useSearchParams();
  const pathname = usePathname();
  const search = params.toString();
  const isStale = stamp !== null && (stamp.search !== search || stamp.pathname !== pathname);

  useEffect(() => {
    if (isStale) clear();
  }, [isStale, clear]);

  if (!stamp || isStale || currentWeek === null) return null;
  const filters = contributionFiltersSchema.parse(searchParamsRecord(params));
  const reason = savedOutsideReason(stamp.entry, filters, currentWeek);
  if (reason === null) return null;

  const { saved } = messages.contributions.list;
  const href = stamp.entry.week ? savedWeekHref(locale, stamp.entry.week, currentWeek) : null;

  return {
    text: formatMessage(reason === 'dates' ? saved.outsideDates : saved.outsideFilters, {
      date: formatCalendarDate(locale, stamp.entry.date),
    }),
    href,
    handleShowWeek(event) {
      if (href && !isModifiedClick(event)) markFilterFocus({ control: 'from', href });
    },
    handleClose() {
      clear();
      restoreFocus(openerRef.current);
    },
  };
}
