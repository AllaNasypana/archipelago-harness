import type { ReactElement } from 'react';
import { ComparisonTable } from '@/components/ui/comparison-table';
import { NoPlanComparison } from '@/components/ui/no-plan-comparison';
import { SummaryCards } from '@/components/ui/summary-cards';
import { contributionListHref } from '@/features/contributions';
import type { Locale } from '@/features/i18n';
import type { WeekReview } from '@/lib/api/get-week-review';
import type { ComparedVersion } from '@/lib/api/version-attention';
import type { WeekVersionView } from '../../types';
import { GoalProgressSection } from './goal-progress-section';
import { WeekSections } from './week-sections';
import { WeeklyAttentionSection } from './weekly-attention-section';

type WeekContentProps = { locale: Locale; review: WeekReview };

/**
 * The cards, Weekly Attention, comparison and Goal Progress of a week that was read. Synchronous:
 * it reads nothing. Weekly Attention and Goal Progress are the same for both plan versions.
 */
export function WeekContent({ locale, review }: WeekContentProps): ReactElement {
  const { weekStart, weekEnd, trackedMinutes, original, current, progress } = review;
  const weeklyAttention =
    review.weeklyAttention.length > 0 ? (
      <WeeklyAttentionSection locale={locale} goals={review.weeklyAttention} />
    ) : null;
  const goalProgress = (
    <GoalProgressSection locale={locale} hasPlan={current !== null} goals={progress} />
  );
  const summaryOf = (version: ComparedVersion | null) => (
    <SummaryCards locale={locale} isPast trackedMinutes={trackedMinutes} version={version} />
  );

  if (!current) {
    return (
      <>
        {summaryOf(null)}
        {weeklyAttention}
        <NoPlanComparison
          locale={locale}
          isPast
          contributionsHref={
            trackedMinutes > 0
              ? contributionListHref(locale, { from: weekStart, to: weekEnd })
              : null
          }
        />
        {goalProgress}
      </>
    );
  }

  const viewOf = (version: ComparedVersion): WeekVersionView => ({
    number: version.version,
    summary: summaryOf(version),
    comparison: (
      <ComparisonTable locale={locale} isPast version={version} trackedMinutes={trackedMinutes} />
    ),
  });

  return (
    <>
      <WeekSections
        weeklyAttention={weeklyAttention}
        current={viewOf(current)}
        original={original && original.version !== current.version ? viewOf(original) : null}
      />
      {goalProgress}
    </>
  );
}
