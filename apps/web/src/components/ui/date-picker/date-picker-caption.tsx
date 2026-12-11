'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatCalendarYear, formatMonthName, useI18n } from '@/features/i18n';
import { clampMonth, isoYear, shiftMonth, yearRange } from './calendar-date';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';

type DatePickerCaptionProps = {
  /** A day of the shown month. */
  month: string;
  /** The year the year list is centred on: the chosen date's, else today's. */
  anchorYear: number;
  yearSpan: number;
  /** The first month that can be shown. */
  earliest: string;
  highest: string;
  onMonthChange: (isoDate: string) => void;
};

const MONTHS = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0'));

/** Previous month, the month and year Selects, Next month. */
export function DatePickerCaption({
  month,
  anchorYear,
  yearSpan,
  earliest,
  highest,
  onMonthChange,
}: DatePickerCaptionProps) {
  const { locale, messages } = useI18n();
  const { datePicker } = messages.fields;
  const year = month.slice(0, 4);
  const monthNumber = month.slice(5, 7);
  const monthOptions = MONTHS.map((number) => ({
    value: number,
    label: formatMonthName(locale, `${year}-${number}-01`),
  }));
  const yearOptions = yearRange(anchorYear, yearSpan).map((option) => ({
    value: isoYear(option),
    label: formatCalendarYear(locale, `${isoYear(option)}-01-01`),
  }));

  return (
    <div className="mb-2 flex items-center justify-between gap-1">
      <Button
        type="button"
        variant="ghost"
        size="iconSm"
        aria-label={datePicker.previousMonth}
        disabled={month.slice(0, 7) <= earliest.slice(0, 7)}
        onClick={() => onMonthChange(shiftMonth(month, -1))}
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
      </Button>
      <Select
        aria-label={datePicker.month}
        className="h-8 w-auto font-medium"
        options={monthOptions}
        value={monthNumber}
        onValueChange={(number) =>
          onMonthChange(clampMonth(`${year}-${number}-01`, earliest, highest))
        }
      />
      <Select
        aria-label={datePicker.year}
        className="h-8 w-auto font-medium"
        options={yearOptions}
        value={year}
        onValueChange={(next) =>
          onMonthChange(clampMonth(`${next}-${monthNumber}-01`, earliest, highest))
        }
      />
      <Button
        type="button"
        variant="ghost"
        size="iconSm"
        aria-label={datePicker.nextMonth}
        disabled={month.slice(0, 7) >= highest.slice(0, 7)}
        onClick={() => onMonthChange(shiftMonth(month, 1))}
      >
        <ChevronRight aria-hidden="true" className="size-4" />
      </Button>
    </div>
  );
}
