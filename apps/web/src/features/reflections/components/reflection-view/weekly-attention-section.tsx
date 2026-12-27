import type { ReactElement } from 'react';
import { getMessages, type Locale } from '@/features/i18n';
import type { WeekGoalDays } from '@/lib/api/get-week-review';
import { WEEKLY_ATTENTION_TITLE_ID } from '../../constants';
import { toWeekChartView } from '../../utils/week-chart';
import { WeekChart } from './week-chart';
import { WeekLegend } from './week-legend';

type WeeklyAttentionSectionProps = { locale: Locale; goals: WeekGoalDays[] };

/** The recorded time of a week by day and Goal; only for a week with time. */
export function WeeklyAttentionSection({
  locale,
  goals,
}: WeeklyAttentionSectionProps): ReactElement {
  const { reflections, goals: goalMessages } = getMessages(locale);
  const text = reflections.week.weeklyAttention;
  const view = toWeekChartView(locale, goals);

  return (
    <section className="card section-card" aria-labelledby={WEEKLY_ATTENTION_TITLE_ID}>
      <h2 id={WEEKLY_ATTENTION_TITLE_ID} className="section-title">
        {text.title}
      </h2>
      <p className="text-sm text-muted-foreground">{text.description}</p>
      <WeekChart view={view} />
      <WeekLegend label={goalMessages.list.heading} series={view.series} />
    </section>
  );
}
