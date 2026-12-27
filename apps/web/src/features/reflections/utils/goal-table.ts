import {
  formatDuration,
  formatInteger,
  formatMessage,
  type Locale,
  type Messages,
} from '@/features/i18n';
import type { AttentionWeekday, FilteredSeries, GoalTable } from '../types';

/** The blue steps of a cell, in fifths of the largest one. */
const STEPS = 5;

/** The step of a cell from 1 to 5; 0, no step, for a day without time. */
export function cellStep(minutes: number, largest: number): number {
  if (minutes <= 0) return 0;
  return Math.min(STEPS, Math.floor((minutes * STEPS) / largest) + 1);
}

/** The By goal table of the shown series; `position` is the place in the whole list, its colour. */
export function toGoalTable(
  locale: Locale,
  messages: Messages,
  weekdays: AttentionWeekday[],
  series: FilteredSeries[],
): GoalTable {
  const text = messages.reflections.week.weeklyAttention;
  const shown = series.map((one, position) => ({ ...one, position })).filter((one) => one.isShown);
  const largest = Math.max(...shown.flatMap((one) => one.minutes));
  const rows = shown.map(({ key, position, label, minutes }) => ({
    key,
    position,
    label,
    cells: weekdays.map(({ title }, day) => {
      const time = minutes[day] ?? 0;
      return {
        step: cellStep(time, largest),
        text: time > 0 ? formatInteger(locale, time) : '–',
        name: formatMessage(text.emptyDayName, {
          day: title,
          total: formatDuration(locale, time),
        }),
      };
    }),
  }));
  return {
    columns: weekdays,
    rows,
    smallest: formatDuration(locale, 0),
    largest: formatDuration(locale, largest),
  };
}
