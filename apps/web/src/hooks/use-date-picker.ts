import { useState, type KeyboardEvent } from 'react';
import { clampMonth } from '@/lib/utils/calendar-date';

const LOWEST_DAY = '0001-01-01';
const HIGHEST_DAY = '9999-12-31';

type UseDatePickerOptions = {
  value: string;
  today: string;
  min?: string;
  max?: string;
  onValueChange: (value: string) => void;
};

/**
 * A date picker's open state, the shown month (reset to the chosen day, else today, on each open; a chosen day before `min` or after `max` opens on that bound),
 * the choose / clear actions and the keys of the closed field (D-03-50, D-03-37).
 */
export function useDatePicker({ value, today, min, max, onValueChange }: UseDatePickerOptions) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(today);
  const anchor = value || today;
  const lowest = min ?? LOWEST_DAY;
  const highest = max ?? HIGHEST_DAY;
  const isBeforeLowest = Boolean(value) && value < lowest;
  // A value before `min` stays shown and dimmed: the calendar reaches back to its month, no further.
  const earliest = isBeforeLowest ? value : lowest;
  // A value after `max` is mirrored: the calendar reaches forward to its month, no further.
  const isAfterHighest = Boolean(value) && value > highest;
  const latest = isAfterHighest ? value : highest;
  const openDay = isBeforeLowest ? lowest : isAfterHighest ? highest : anchor;

  function handleOpenChange(next: boolean) {
    if (next) setMonth(openDay);
    setOpen(next);
  }

  function handleMonthChange(isoDate: string) {
    setMonth(clampMonth(isoDate, earliest, latest));
  }

  function handleChoose(isoDate: string) {
    onValueChange(isoDate);
    setOpen(false);
  }

  function handleClear() {
    handleChoose('');
  }

  function handleTriggerKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      handleOpenChange(true);
      return;
    }
    const isSubmitEnter = event.key === 'Enter' && (event.ctrlKey || event.metaKey);
    if (event.key === 'Enter' && (event.repeat || isSubmitEnter)) event.preventDefault();
  }

  /** Radix focuses the first control; the calendar starts on the chosen day, else today. */
  function handleOpenAutoFocus(event: Event) {
    event.preventDefault();
    (event.currentTarget as HTMLElement)
      .querySelector<HTMLElement>(`[data-day="${openDay}"] button`)
      ?.focus();
  }

  /** The panel's Enter never reaches the form (React events cross the portal), a held one acts on nothing. */
  function handlePanelKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Enter') return;
    event.stopPropagation();
    if (event.repeat) event.preventDefault();
  }

  return {
    open,
    month,
    anchor,
    lowest,
    earliest,
    highest,
    latest,
    handleOpenChange,
    handleMonthChange,
    handleChoose,
    handleClear,
    handleTriggerKeyDown,
    handleOpenAutoFocus,
    handlePanelKeyDown,
  };
}
