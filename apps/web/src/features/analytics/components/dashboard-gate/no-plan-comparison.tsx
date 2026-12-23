import { CalendarX } from 'lucide-react';
import type { ReactElement } from 'react';
import { PillButton } from '@/components/ui/pill-button';
import { StateBlock } from '@/components/ui/state-block';
import { getMessages, type Locale } from '@/features/i18n';
import type { DashboardPeriod } from '../../types';
import { ComparisonSection } from './comparison-section';

type NoPlanComparisonProps = { locale: Locale; period: DashboardPeriod; hasTime: boolean };

/** The section of a week without a confirmed plan: disabled pills and why there is no table. */
export function NoPlanComparison({ locale, period, hasTime }: NoPlanComparisonProps): ReactElement {
  const { dashboard, focus } = getMessages(locale);
  const text = dashboard.comparison;
  const isPrevious = period === 'previous';
  const currentText = hasTime ? text.noPlan.withTime : text.noPlan.withoutTime;

  return (
    <ComparisonSection
      title={text.title}
      pillsLabel={focus.comparison.versionGroup}
      pills={
        <>
          <PillButton pressed={false} disabled>
            {text.currentPlan}
          </PillButton>
          <PillButton pressed={false} disabled>
            {text.originalPlan}
          </PillButton>
        </>
      }
    >
      <StateBlock
        inline
        icon={CalendarX}
        tone="bg-muted text-muted-foreground"
        title={isPrevious ? dashboard.summary.noPlan : text.noPlan.title}
        text={isPrevious ? text.noPlan.previous : currentText}
      />
    </ComparisonSection>
  );
}
