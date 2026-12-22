import {
  formatCalendarRange,
  formatList,
  formatMessage,
  formatPlural,
  type Locale,
  type Messages,
} from '@/features/i18n';
import type { GoalImpact, GoalImpactKind } from '../types';

/** The lines a confirmation adds to its list, in order: the stays line, then the weeks line. */
export function goalImpactLines(
  locale: Locale,
  messages: Messages,
  kind: GoalImpactKind,
  { weeks, staysInCurrentWeek }: GoalImpact,
): string[] {
  const { archiveDialog, completeDialog } = messages.goals.details;
  const lines: string[] = [];
  if (kind === 'completion' && staysInCurrentWeek) lines.push(completeDialog.staysInCurrentWeek);
  if (weeks.length > 0) {
    const list = formatList(
      locale,
      weeks.map((week) => formatCalendarRange(locale, week.weekStart, week.weekEnd)),
    );
    const plural = kind === 'archive' ? archiveDialog.weeks : completeDialog.weeks;
    lines.push(formatMessage(formatPlural(locale, plural, weeks.length), { weeks: list }));
  }
  return lines;
}
