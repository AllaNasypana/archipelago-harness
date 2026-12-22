'use client';

import type { ReactNode } from 'react';
import { DayPicker } from 'react-day-picker';
import {
  formatCalendarDay,
  formatMonthYear,
  formatWeekdayLong,
  formatWeekdayShort,
  useI18n,
} from '@/features/i18n';
import { toIsoDate, toUtcDate } from './calendar-date';
import { cn } from '@/lib/utils/cn';
import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/styles/button-variants';
import { DatePickerCaption } from './date-picker-caption';
import { DatePickerDay } from './date-picker-day';
import { DatePickerMonthCaption } from './date-picker-month-caption';
import { DatePickerWeekdays } from './date-picker-weekdays';

type DatePickerCalendarProps = {
  value: string;
  today: string;
  /** A day of the shown month. */
  month: string;
  /** The first and last day that can be chosen, or the first and last day of the calendar. */
  lowest: string;
  /** The first month the calendar reaches: `lowest`, or the month of a chosen day before it. */
  earliest: string;
  highest: string;
  /** The last month the calendar reaches: `highest`, or the month of a chosen day after it. */
  latest: string;
  yearSpan: number;
  anchorYear: number;
  clearable: boolean;
  /** The week drawn chosen (week mode); a day still chooses its own date. */
  week?: { start: string; end: string };
  footer?: (choose: (day: string) => void) => ReactNode;
  onMonthChange: (isoDate: string) => void;
  onChoose: (isoDate: string) => void;
  onClear: () => void;
};

/** Today's ring and the chosen day's fill over the ghost icon button's states (§9a). */
const DAY_BUTTON = cn(
  buttonVariants({ variant: 'ghost', size: 'icon' }),
  'group-data-[today=true]:font-semibold group-data-[today=true]:text-primary group-data-[today=true]:ring-1 group-data-[today=true]:ring-inset group-data-[today=true]:ring-primary group-aria-selected:bg-primary group-aria-selected:font-semibold group-aria-selected:text-primary-foreground group-aria-selected:hover:bg-primary-hover group-aria-selected:hover:text-primary-foreground group-aria-selected:active:bg-primary-active group-aria-selected:active:text-primary-foreground group-aria-selected:group-data-[today=true]:text-primary-foreground',
);

/** One row hovered is one week: its days take the hover surface together. */
const WEEK_ROW_HOVER =
  'group-hover/week:bg-muted group-hover/week:group-aria-selected:bg-primary-hover group-hover/week:group-aria-selected:text-primary-foreground';

/** The month grid; the library gets today, limits, month and every text from props (R4, C2). */
export function DatePickerCalendar({
  value,
  today,
  month,
  lowest,
  earliest,
  highest,
  latest,
  yearSpan,
  anchorYear,
  clearable,
  week,
  footer,
  onMonthChange,
  onChoose,
  onClear,
}: DatePickerCalendarProps) {
  const { locale, messages } = useI18n();
  const { datePicker } = messages.fields;
  const chooseDay = (_selected: unknown, triggerDate: Date) => onChoose(toIsoDate(triggerDate));

  return (
    <>
      <DatePickerCaption
        month={month}
        anchorYear={anchorYear}
        yearSpan={yearSpan}
        earliest={earliest}
        highest={latest}
        onMonthChange={onMonthChange}
      />
      <DayPicker
        lang={locale}
        {...(week
          ? {
              mode: 'range',
              required: true,
              onSelect: chooseDay,
              selected: { from: toUtcDate(week.start), to: toUtcDate(week.end) },
            }
          : {
              mode: 'single',
              required: true,
              onSelect: chooseDay,
              selected: value ? toUtcDate(value) : undefined,
            })}
        timeZone="UTC"
        weekStartsOn={1}
        today={toUtcDate(today)}
        month={toUtcDate(month)}
        onMonthChange={(next) => onMonthChange(toIsoDate(next))}
        startMonth={toUtcDate(earliest)}
        endMonth={toUtcDate(latest)}
        disabled={[{ before: toUtcDate(lowest) }, { after: toUtcDate(highest) }]}
        hideNavigation
        components={{
          MonthCaption: DatePickerMonthCaption,
          Weekdays: DatePickerWeekdays,
          Day: DatePickerDay,
        }}
        formatters={{
          formatWeekdayName: (date) => formatWeekdayShort(locale, toIsoDate(date)),
          formatCaption: (date) => formatMonthYear(locale, toIsoDate(date)),
        }}
        labels={{
          labelNav: () => datePicker.panel,
          labelGrid: (date) => formatMonthYear(locale, toIsoDate(date)),
          labelDayButton: (date) => formatCalendarDay(locale, toIsoDate(date)),
          labelWeekday: (date) => formatWeekdayLong(locale, toIsoDate(date)),
          labelPrevious: () => datePicker.previousMonth,
          labelNext: () => datePicker.nextMonth,
        }}
        classNames={{
          month_grid: 'border-separate border-spacing-0',
          weekday: 'size-9 text-center text-xs font-medium text-muted-foreground',
          day: 'group p-0 text-center',
          week: 'group/week',
          day_button: cn(DAY_BUTTON, week && WEEK_ROW_HOVER),
        }}
      />
      {clearable && value ? (
        <Button type="button" variant="ghost" size="sm" className="mt-2 w-full" onClick={onClear}>
          {datePicker.clear}
        </Button>
      ) : null}
      {footer?.(onChoose)}
    </>
  );
}
