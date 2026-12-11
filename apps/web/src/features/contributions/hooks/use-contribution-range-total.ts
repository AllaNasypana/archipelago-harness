'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import {
  formatCalendarDate,
  formatCalendarRange,
  formatDuration,
  formatMessage,
  useI18n,
} from '@/features/i18n';
import { useSessionClearRedirect } from '@/hooks/use-session-clear-redirect';
import type { Today } from '@/lib/api/get-today';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { contributionFiltersSchema } from '../schemas/contribution-filters-schema';
import type { ContributionRangeTotalView } from '../types';
import { contributionRange } from '../utils/contribution-range';
import { contributionTotalQueryOptions } from '../utils/contribution-total-query';

/** The range of the URL (or the api's week) and the total of every matching Contribution. */
export function useContributionRangeTotal(week: Today): ContributionRangeTotalView {
  const { locale, messages } = useI18n();
  const { range: text } = messages.contributions.list;
  const redirectIfEnded = useSessionClearRedirect();
  const filters = contributionFiltersSchema.parse(searchParamsRecord(useSearchParams()));
  const { data, isFetching, isPlaceholderData } = useQuery({
    ...contributionTotalQueryOptions(filters, redirectIfEnded),
    placeholderData: keepPreviousData,
  });

  const range = contributionRange(filters, week);
  if (range === null) return { range: null, isThisWeek: false, total: { kind: 'none' } };

  const date = (isoDate: string) => formatCalendarDate(locale, isoDate);
  let rangeText: string;
  if (range.kind === 'upTo') rangeText = formatMessage(text.upTo, { date: date(range.to) });
  else if (range.kind === 'from') rangeText = formatMessage(text.from, { date: date(range.from) });
  else rangeText = formatCalendarRange(locale, range.from, range.to);

  let total: ContributionRangeTotalView['total'] = { kind: 'none' };
  if (data?.kind === 'failed') total = { kind: 'unavailable' };
  else if (data?.kind === 'total' && data.total.count > 0) {
    total = {
      kind: 'value',
      text: formatDuration(locale, data.total.totalMinutes),
      isBusy: isFetching || isPlaceholderData,
    };
  }
  return { range: rangeText, isThisWeek: range.kind === 'week', total };
}
