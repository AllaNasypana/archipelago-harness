'use client';

import { useQuery } from '@tanstack/react-query';
import { formatCalendarRange, formatMessage, useI18n } from '@/features/i18n';
import { weekOfQueryOptions } from '../utils/week-of-query';

/**
 * The cross-week sentence when the chosen Date is in another week than the stored one, else `null`.
 * Both weeks come from the api (ADR-014); a pending or failed read shows nothing.
 */
export function useCrossWeekLine(storedDate: string, date: string): string | null {
  const { locale, messages } = useI18n();
  const stored = useQuery(weekOfQueryOptions(storedDate)).data;
  const chosen = useQuery(weekOfQueryOptions(date)).data;
  if (stored?.kind !== 'week' || chosen?.kind !== 'week') return null;
  if (stored.week.weekStart === chosen.week.weekStart) return null;
  return formatMessage(messages.contributions.edit.crossWeek, {
    from: formatCalendarRange(locale, stored.week.weekStart, stored.week.weekEnd),
    to: formatCalendarRange(locale, chosen.week.weekStart, chosen.week.weekEnd),
  });
}
