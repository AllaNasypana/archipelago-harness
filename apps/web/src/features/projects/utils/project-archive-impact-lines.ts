import {
  formatCalendarRange,
  formatList,
  formatMessage,
  formatPlural,
  type Locale,
  type Messages,
} from '@/features/i18n';
import type { ProjectArchiveImpact } from '../types';

/** The Goals and weeks lines of the Archive Project dialog; `null` for one that does not apply. */
export function projectArchiveImpactLines(
  locale: Locale,
  messages: Messages,
  { goalCount, weeks }: ProjectArchiveImpact,
): { goalsLine: string | null; weeksLine: string | null } {
  const { goals, weeks: weeksText } = messages.projects.details.archiveDialog;
  const list = formatList(
    locale,
    weeks.map((week) => formatCalendarRange(locale, week.weekStart, week.weekEnd)),
  );
  return {
    goalsLine: goalCount > 0 ? formatPlural(locale, goals, goalCount) : null,
    weeksLine:
      weeks.length > 0
        ? formatMessage(formatPlural(locale, weeksText, weeks.length), { weeks: list })
        : null,
  };
}
