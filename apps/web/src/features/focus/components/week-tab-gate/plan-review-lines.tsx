import { TriangleAlert } from 'lucide-react';
import { formatMessage, formatPercent, getMessages, type Locale } from '@/features/i18n';
import type { NeedsReviewReason } from '@/lib/api/get-weekly-plan';

type PlanReviewLinesProps = { reasons: NeedsReviewReason[]; unallocated: number; locale: Locale };

/** Why the api marks the plan Needs Review: one line per reason when a Goal is not active. */
export function PlanReviewLines({ reasons, unallocated, locale }: PlanReviewLinesProps) {
  const text = getMessages(locale).focus.plan.reviewReasons;
  if (!reasons.includes('inactive_goals')) return null;

  return reasons.map((reason) => (
    <p key={reason} className="hint-line">
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
      {reason === 'unallocated'
        ? formatMessage(text.unallocated, { percent: formatPercent(locale, unallocated) })
        : text.inactiveGoals}
    </p>
  ));
}
