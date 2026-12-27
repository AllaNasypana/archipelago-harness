import type { ReactElement } from 'react';
import type { Locale } from '@/features/i18n';
import type { WeekGoalDays } from '@/lib/api/get-week-review';
import { WEEKLY_ATTENTION_TITLE_ID } from '../../constants';
import { toAttentionSeries, toWeekdays } from '../../utils/week-chart';
import { WeeklyAttentionContent } from './weekly-attention-content';

type WeeklyAttentionSectionProps = { locale: Locale; goals: WeekGoalDays[] };

/** The recorded time of a week by day and Goal; only for a week with time. */
export function WeeklyAttentionSection({
  locale,
  goals,
}: WeeklyAttentionSectionProps): ReactElement {
  return (
    <section className="card section-card" aria-labelledby={WEEKLY_ATTENTION_TITLE_ID}>
      <WeeklyAttentionContent
        weekdays={toWeekdays(locale, goals)}
        series={toAttentionSeries(locale, goals)}
      />
    </section>
  );
}
