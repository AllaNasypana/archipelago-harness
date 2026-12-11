'use client';

import * as PopoverPrimitive from '@radix-ui/react-popover';
import { Calendar } from 'lucide-react';
import type { ComponentProps } from 'react';
import { formatCalendarDate, useI18n } from '@/features/i18n';
import { useDatePicker } from './use-date-picker';
import { cn } from '@/lib/utils/cn';
import { DatePickerCalendar } from './date-picker-calendar';
import { fieldLabelId } from '@/components/ui/field-label-id';
import { fieldSurface } from '@/components/ui/field-surface';
import { popoverSurface } from '@/components/ui/popover-surface';

const DEFAULT_YEAR_SPAN = 100;

export type DatePickerProps = Omit<
  ComponentProps<'button'>,
  'value' | 'defaultValue' | 'onChange' | 'children'
> & {
  /** `''` or `YYYY-MM-DD`. */
  value: string;
  onValueChange: (value: string) => void;
  /** The api's today, never the browser clock. */
  today: string;
  /** The first and last day that can be chosen; days outside are dimmed, a chosen value outside them stays shown. */
  min?: string;
  max?: string;
  clearable?: boolean;
  /** Years listed on each side of the chosen year (else today's). */
  yearSpan?: number;
  /** The edge of the field the calendar aligns to. */
  align?: 'start' | 'end';
};

/** A date field: a button with the field surface that opens a Monday-first calendar (D-03-50). */
export function DatePicker({
  value,
  onValueChange,
  today,
  min,
  max,
  clearable = false,
  yearSpan = DEFAULT_YEAR_SPAN,
  align = 'start',
  id,
  className,
  onKeyDown,
  ...props
}: DatePickerProps) {
  const { locale, messages } = useI18n();
  const picker = useDatePicker({ value, today, min, max, onValueChange });
  const text = value ? formatCalendarDate(locale, value) : messages.fields.datePicker.placeholder;

  return (
    <PopoverPrimitive.Root modal open={picker.open} onOpenChange={picker.handleOpenChange}>
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          {...props}
          id={id}
          {...(id && { 'aria-labelledby': `${fieldLabelId(id)} ${id}`, 'aria-label': text })}
          aria-haspopup="dialog"
          data-date-picker-trigger=""
          className={cn(
            fieldSurface,
            'flex h-10 cursor-pointer items-center justify-between gap-2 text-left',
            className,
          )}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            picker.handleTriggerKeyDown(event);
          }}
        >
          <span className={cn('numeric truncate', !value && 'text-muted-foreground')}>{text}</span>
          <Calendar aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          side="bottom"
          align={align}
          sideOffset={4}
          collisionPadding={8}
          aria-label={messages.fields.datePicker.panel}
          onOpenAutoFocus={picker.handleOpenAutoFocus}
          onKeyDown={picker.handlePanelKeyDown}
          className={cn(popoverSurface, 'max-w-[var(--radix-popper-available-width)] p-2')}
        >
          <DatePickerCalendar
            value={value}
            today={today}
            month={picker.month}
            lowest={picker.lowest}
            earliest={picker.earliest}
            highest={picker.highest}
            latest={picker.latest}
            yearSpan={yearSpan}
            anchorYear={Number(picker.anchor.slice(0, 4))}
            clearable={clearable}
            onMonthChange={picker.handleMonthChange}
            onChoose={picker.handleChoose}
            onClear={picker.handleClear}
          />
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
