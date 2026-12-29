import {
  formatMessage,
  formatPercent,
  formatWholePercentagePoints,
  getMessages,
  type Locale,
} from '@/features/i18n';
import type { WeekGoalProgress } from '@/lib/api/get-week-review';
import type { ProgressRow } from '../types';
import { repeatedNameIds } from './week-chart';

/** The reviewed Goals in the order of the api, every text formatted. */
export function toProgressRows(locale: Locale, goals: WeekGoalProgress[]): ProgressRow[] {
  const { startToEnd } = getMessages(locale).reflections.week.weeklyAttention;
  const repeated = repeatedNameIds(goals);
  return goals.map(({ goalId, name, project, start, end, change }) => {
    const startText = formatPercent(locale, start);
    const endText = formatPercent(locale, end);
    return {
      key: goalId,
      name,
      project: repeated.has(goalId) ? project.name : null,
      start,
      end,
      startText,
      endText,
      progressText: formatMessage(startToEnd, { start: startText, end: endText }),
      changeText: formatWholePercentagePoints(locale, change),
      direction: change > 0 ? 'rise' : change < 0 ? 'fall' : 'same',
    };
  });
}
