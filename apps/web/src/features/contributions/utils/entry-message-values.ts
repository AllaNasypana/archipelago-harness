import { formatCalendarDate, formatDuration } from '@/features/i18n';
import type { Locale } from '@/features/i18n';

/** The `{duration}`, `{date}` and `{goal}` values of a message that names an entry. */
export function entryMessageValues(
  locale: Locale,
  {
    durationMinutes,
    date,
    goal,
  }: { durationMinutes: number; date: string; goal: { name: string } },
): { duration: string; date: string; goal: string } {
  return {
    duration: formatDuration(locale, durationMinutes),
    date: formatCalendarDate(locale, date),
    goal: goal.name,
  };
}
