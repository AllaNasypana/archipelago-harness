import { FinalizedBadge } from '@/components/ui/finalized-badge';
import { GoalStatusBadge } from '@/components/ui/goal-status-badge';
import { LockBadge } from '@/components/ui/lock-badge';
import { getMessages, type Locale } from '@/features/i18n';
import type { ContributionRestriction } from '../../types';

/** The one badge that says why a row is read-only; no action. */
export function ContributionRestrictionBadge({
  restriction,
  locale,
  canWrap,
}: {
  restriction: NonNullable<ContributionRestriction>;
  locale: Locale;
  canWrap?: boolean;
}) {
  const { list } = getMessages(locale).contributions;
  const archivedBadges = {
    'goal-archived': list.restriction.goalArchived,
    'project-archived': list.restriction.projectArchived,
    'both-archived': list.restriction.bothArchived,
  };

  if (restriction === 'finalized') return <FinalizedBadge />;
  if (restriction === 'goal-completed') return <GoalStatusBadge status="completed" />;
  return <LockBadge canWrap={canWrap}>{archivedBadges[restriction]}</LockBadge>;
}
