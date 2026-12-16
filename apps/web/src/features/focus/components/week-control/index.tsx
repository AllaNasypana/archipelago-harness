'use client';

import { CalendarCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { useI18n } from '@/features/i18n';
import { WEEK_FOCUS_KINDS } from '../../constants';
import { useWeekCalendar } from '../../hooks/use-week-calendar';
import { useWeekFocus } from '../../hooks/use-week-focus';
import type { WeekView, WeeklyFocusTab } from '../../types';
import { weekStepHrefs } from '../../utils/week-step-hrefs';
import { WeekMarkedLink } from '../week-marked-link';
import { WeekStepLink } from './week-step-link';

type WeekControlProps = { view: WeekView; tab: WeeklyFocusTab };

/** Previous, the week calendar and Next, with the way back to the current week (AC-3, AC-4). */
export function WeekControl({ view, tab }: WeekControlProps) {
  const { locale, messages } = useI18n();
  const text = messages.focus.page;
  const root = useWeekFocus<HTMLDivElement>(WEEK_FOCUS_KINDS, view.weekStart);
  const { handleChoose } = useWeekCalendar(locale, view, tab);
  const hrefs = weekStepHrefs(locale, view, tab);
  const limitId = useId();

  return (
    <div ref={root} className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
      <div role="group" aria-label={text.week} className="flex items-center gap-2">
        <WeekStepLink
          href={hrefs.previous}
          label={text.previousWeek}
          icon={ChevronLeft}
          mark="previous"
        />
        <DatePicker
          today={view.today}
          value={view.weekStart}
          week={{ start: view.weekStart, end: view.weekEnd }}
          max={view.lastPlannableWeekEnd}
          align="end"
          onValueChange={handleChoose}
          data-week-focus="range"
          className="h-9 min-w-0 flex-1 px-2 font-medium whitespace-nowrap xs:px-3 sm:w-auto sm:flex-none"
          footer={(choose) => (
            <div className="mt-2 flex flex-col gap-1 border-t border-border pt-2">
              <p className="px-2 text-xs text-muted-foreground">{text.limit}</p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => choose(view.currentWeekStart)}
              >
                {text.thisWeek}
              </Button>
            </div>
          )}
        />
        <WeekStepLink
          href={hrefs.next}
          label={text.nextWeek}
          icon={ChevronRight}
          mark="next"
          describedBy={hrefs.next === null ? limitId : undefined}
        />
        {hrefs.next === null ? (
          <span id={limitId} className="sr-only">
            {text.limit}
          </span>
        ) : null}
      </div>
      {hrefs.current ? (
        <WeekMarkedLink href={hrefs.current} mark="current" className="icon-link">
          <CalendarCheck aria-hidden="true" className="size-4" />
          {text.currentWeekLink}
        </WeekMarkedLink>
      ) : null}
    </div>
  );
}
