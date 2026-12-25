import { CircleCheck } from 'lucide-react';
import type { ReactElement } from 'react';
import { getMessages, type Locale } from '@/features/i18n';
import type { DashboardVersion, DashboardWeek } from '@/lib/api/get-dashboard';
import { INSIGHTS_TITLE_ID } from '../../constants';
import { insightView } from '../../utils/insight-view';
import { InsightItem } from './insight-item';

type InsightsSectionProps = {
  locale: Locale;
  week: Pick<DashboardWeek, 'period' | 'weekStart'>;
  version: DashboardVersion;
  canAddContribution: boolean;
};

/** One version's insights, in the order of the api. */
export function InsightsSection({
  locale,
  week,
  version,
  canAddContribution,
}: InsightsSectionProps): ReactElement {
  const text = getMessages(locale).dashboard.insights;
  const context = {
    locale,
    week,
    unplannedMinutes: version.unplannedMinutes,
    canAddContribution,
  };

  return (
    <section className="card section-card" aria-labelledby={INSIGHTS_TITLE_ID}>
      <h2 id={INSIGHTS_TITLE_ID} className="section-title">
        {text.title}
      </h2>
      {version.insights.length === 0 ? (
        <p className="hint-line">
          <CircleCheck aria-hidden="true" className="line-icon" />
          {text.none[week.period]}
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {version.insights.map((insight) => (
            <InsightItem
              key={insight.kind === 'deviation' ? insight.goalId : insight.kind}
              view={insightView(insight, context)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
