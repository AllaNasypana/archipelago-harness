import { ArrowRight, CalendarX } from 'lucide-react';
import Link from 'next/link';
import type { ReactElement, ReactNode } from 'react';
import { ComparisonSection } from '@/components/ui/comparison-section';
import { PillButton } from '@/components/ui/pill-button';
import { StateBlock } from '@/components/ui/state-block';
import { getMessages, type Locale } from '@/features/i18n';

type NoPlanComparisonProps = {
  locale: Locale;
  /** A week that ended: its texts say "that week". */
  isPast: boolean;
  /** The Contributions of the week, `null` without tracked time: the block then has no action. */
  contributionsHref: string | null;
  /** The next step of the Current Week, before the link. */
  step?: ReactNode;
};

/** The section of a week without a confirmed plan: disabled pills and why there is no table. */
export function NoPlanComparison({
  locale,
  isPast,
  contributionsHref,
  step,
}: NoPlanComparisonProps): ReactElement {
  const { dashboard, focus } = getMessages(locale);
  const text = dashboard.comparison;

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
        title={isPast ? dashboard.summary.noPlan : text.noPlan.title}
        text={isPast ? text.noPlan.previous : text.noPlan.withTime}
        action={
          contributionsHref ? (
            <>
              {step}
              <p className="mt-4">
                <Link href={contributionsHref} className="icon-link">
                  {isPast ? text.noPlan.viewPreviousContributions : text.noPlan.viewContributions}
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
