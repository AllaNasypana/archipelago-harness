import { Clock, Target, Zap } from 'lucide-react';
import type { ReactElement } from 'react';
import { SummaryGrid } from '@/components/ui/summary-grid';
import {
  formatDuration,
  formatMessage,
  formatShare,
  getMessages,
  type Locale,
} from '@/features/i18n';
import type { ComparedVersion } from '@/lib/api/version-attention';
import { SummaryCard } from './summary-card';
import { summaryShares } from './summary-shares';

type SummaryCardsProps = {
  locale: Locale;
  /** A week that ended: its texts say "that week". */
  isPast: boolean;
  trackedMinutes: number;
  /** The plan version the Focus and Unplanned cards follow, `null` without a plan. */
  version: ComparedVersion | null;
};

export function SummaryCards({
  locale,
  isPast,
  trackedMinutes,
  version,
}: SummaryCardsProps): ReactElement {
  const text = getMessages(locale).dashboard.summary;
  const shares = summaryShares(version);

  return (
    <section aria-label={text.label}>
      <SummaryGrid>
        <SummaryCard
          icon={Clock}
          tone="bg-primary-soft text-accent-foreground"
          label={text.tracked}
          value={formatDuration(locale, trackedMinutes)}
          line={text.trackedLine[isPast ? 'previous' : 'current']}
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
