import { Clock, Target, Zap } from 'lucide-react';
import type { ReactElement } from 'react';
import {
  formatDuration,
  formatMessage,
  formatShare,
  getMessages,
  type Locale,
} from '@/features/i18n';
import type { DashboardVersion, DashboardWeek } from '@/lib/api/get-dashboard';
import { summaryShares } from '../../utils/summary-shares';
import { SummaryGrid } from '../summary-grid';
import { SummaryCard } from './summary-card';

type SummaryCardsProps = {
  locale: Locale;
  week: DashboardWeek;
  /** The plan version the Focus and Unplanned cards follow, `null` without a plan. */
  version: DashboardVersion | null;
};

export function SummaryCards({ locale, week, version }: SummaryCardsProps): ReactElement {
  const text = getMessages(locale).dashboard.summary;
  const shares = summaryShares(version);

  return (
    <section aria-label={text.label}>
      <SummaryGrid>
        <SummaryCard
          icon={Clock}
          tone="bg-primary-soft text-accent-foreground"
          label={text.tracked}
          value={formatDuration(locale, week.trackedMinutes)}
          line={text.trackedLine[week.period]}
        />
        <SummaryCard
          icon={Target}
          tone="bg-info-soft text-info"
          label={text.focus}
          value={shares.reason ? null : formatShare(locale, shares.focus)}
          line={
            shares.reason
              ? text[shares.reason]
              : formatMessage(text.focusLine, {
                  duration: formatDuration(locale, shares.focusMinutes),
                })
          }
        />
        <SummaryCard
          icon={Zap}
          tone="bg-muted text-muted-foreground"
          label={text.unplanned}
          value={shares.reason ? null : formatShare(locale, shares.unplanned)}
          line={
            shares.reason
              ? text[shares.reason]
              : formatMessage(text.unplannedLine, {
                  duration: formatDuration(locale, shares.unplannedMinutes),
                })
          }
        />
      </SummaryGrid>
    </section>
  );
}
