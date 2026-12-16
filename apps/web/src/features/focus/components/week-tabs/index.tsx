'use client';

import { useSearchParams } from 'next/navigation';
import { useI18n } from '@/features/i18n';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { TAB_FOCUS_KINDS, WEEKLY_FOCUS_TABS } from '../../constants';
import { useWeekFocus } from '../../hooks/use-week-focus';
import { weeklyFocusQuerySchema } from '../../schemas/weekly-focus-query-schema';
import { weeklyFocusHref } from '../../utils/weekly-focus-href';
import { WeekMarkedLink } from '../week-marked-link';

/** Plan, Comparison and History as page links that keep the week of the URL (AC-6). */
export function WeekTabs() {
  const { locale, messages } = useI18n();
  const text = messages.focus.page.tabs;
  const { week, tab } = weeklyFocusQuerySchema.parse(searchParamsRecord(useSearchParams()));
  const root = useWeekFocus<HTMLElement>(TAB_FOCUS_KINDS, tab);

  return (
    <nav ref={root} aria-label={text.label} className="tab-bar">
      {WEEKLY_FOCUS_TABS.map((id) => (
        <WeekMarkedLink
          key={id}
          href={weeklyFocusHref(locale, { week: week ?? undefined, tab: id })}
          mark={id === tab ? undefined : 'tab'}
          aria-current={id === tab ? 'page' : undefined}
          className="tab-link"
        >
          {text[id]}
        </WeekMarkedLink>
      ))}
    </nav>
  );
}
