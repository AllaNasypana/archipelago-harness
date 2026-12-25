import { ArrowRight, CalendarX } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement } from 'react';
import { PillButton } from '@/components/ui/pill-button';
import { StateBlock } from '@/components/ui/state-block';
import { contributionListHref } from '@/features/contributions';
import { getMessages, type Locale } from '@/features/i18n';
import type { DashboardWeek } from '@/lib/api/get-dashboard';
import type { NextStepView } from '../../types';
import { ComparisonSection } from './comparison-section';
import { NextStepLink } from './next-step-link';

type NoPlanComparisonProps = {
  locale: Locale;
  week: Pick<DashboardWeek, 'period' | 'weekStart' | 'weekEnd' | 'trackedMinutes'>;
  /** The next step of the Current Week; `null` when there is none to offer. */
  link: NextStepView['link'] | null;
};

/**
 * The section of a week without a confirmed plan: disabled pills and why there is no table. A week
 * with tracked time also links to its Contributions, the Current Week after its next step.
 */
export function NoPlanComparison({ locale, week, link }: NoPlanComparisonProps): ReactElement {
  const { dashboard, focus } = getMessages(locale);
  const text = dashboard.comparison;
  const isPrevious = week.period === 'previous';
  const contributions = isPrevious
    ? {
        href: contributionListHref(locale, { from: week.weekStart, to: week.weekEnd }),
        label: text.noPlan.viewPreviousContributions,
      }
    : { href: `/${locale}/contributions`, label: text.noPlan.viewContributions };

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
          week.trackedMinutes > 0 ? (
            <>
              {link ? <NextStepLink link={link} /> : null}
              <p className="mt-4">
                <Link href={contributions.href} className="icon-link">
                  {contributions.label}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </p>
            </>
          ) : undefined
        }
      />
    </ComparisonSection>
  );
}
