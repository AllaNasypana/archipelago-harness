import { ArrowRight, CalendarX } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { PillButton } from '@/components/ui/pill-button';
import { StateBlock } from '@/components/ui/state-block';
import { getMessages, type Locale } from '@/features/i18n';
import type { DashboardPeriod, NextStepView } from '../../types';
import { ComparisonSection } from './comparison-section';
import { NextStepLink } from './next-step-link';

type NoPlanComparisonProps = {
  locale: Locale;
  period: DashboardPeriod;
  /** The next step of the Current Week; `null` when there is none to offer. */
  link: NextStepView['link'] | null;
};

/**
 * The section of a week without a confirmed plan: disabled pills and why there is no table. The
 * Current Week, drawn here only with tracked time, also links onwards.
 */
export function NoPlanComparison({ locale, period, link }: NoPlanComparisonProps): ReactElement {
  const { dashboard, focus } = getMessages(locale);
  const text = dashboard.comparison;
  const isPrevious = period === 'previous';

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
        text={isPrevious ? text.noPlan.previous : text.noPlan.withTime}
        action={
          isPrevious ? undefined : (
            <>
              {link ? <NextStepLink link={link} /> : null}
              <p className="mt-4">
                <Link href={`/${locale}/contributions`} className="icon-link">
                  {text.noPlan.viewContributions}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </p>
            </>
          )
        }
      />
    </ComparisonSection>
  );
}
