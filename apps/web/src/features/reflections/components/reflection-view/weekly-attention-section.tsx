import type { ReactElement } from 'react';
import type { Locale } from '@/features/i18n';
import type { WeekGoalDays, WeekGoalProgress } from '@/lib/api/get-week-review';
import { WEEKLY_ATTENTION_TITLE_ID } from '../../constants';
import { toProgressRows } from '../../utils/progress-rows';
import { toAttentionSeries, toWeekdays } from '../../utils/week-chart';
import { WeeklyAttentionContent } from './weekly-attention-content';

type WeeklyAttentionSectionProps = {
  locale: Locale;
  goals: WeekGoalDays[];
  /** The Goals of the Current Plan, which Other goals never holds. */
  plannedGoalIds: string[];
  progress: WeekGoalProgress[];
};

/** The recorded time of a week by day and Goal, and its progress; only for a week with time. */
export function WeeklyAttentionSection({
  locale,
  goals,
  plannedGoalIds,
  progress,
}: WeeklyAttentionSectionProps): ReactElement {
  return (
    <section className="card section-card" aria-labelledby={WEEKLY_ATTENTION_TITLE_ID}>
      <WeeklyAttentionContent
        weekdays={toWeekdays(locale, goals)}
        series={toAttentionSeries(locale, goals, plannedGoalIds)}
        progress={toProgressRows(locale, progress)}
      />
    </section>
  );
}
