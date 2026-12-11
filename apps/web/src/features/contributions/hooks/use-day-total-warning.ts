'use client';

import { useQuery } from '@tanstack/react-query';
import { formatCalendarDate, formatDuration, formatMessage, useI18n } from '@/features/i18n';
import { contributionDayTotalQueryOptions } from '../utils/contribution-day-total-query';
import { exceededDayTotal } from '../utils/exceeded-day-total';
import { toDurationMinutes } from '../utils/to-duration-minutes';

/** The day-total warning text for the chosen Date and Duration, or `null` (BR-012); Edit passes the entry's id to leave it out of the total. */
export function useDayTotalWarning(
  date: string,
  hours: string,
  minutes: string,
  excludeId?: string,
): string | null {
  const { locale, messages } = useI18n();
  const { data } = useQuery(contributionDayTotalQueryOptions(date, excludeId));
  if (data?.kind !== 'total') return null;
  const sum = exceededDayTotal(data.total.totalMinutes, toDurationMinutes(hours, minutes));
  if (sum === null) return null;
  return formatMessage(messages.contributions.form.dayTotalOver, {
    date: formatCalendarDate(locale, date),
    total: formatDuration(locale, sum),
  });
}
