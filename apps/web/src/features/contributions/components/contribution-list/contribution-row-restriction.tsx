import { Lock } from 'lucide-react';
import { getMessages, type Locale } from '@/features/i18n';
import type { ContributionListItem, ContributionRestriction } from '../../types';
import { ContributionRestoreAction } from './contribution-restore-action';

/** The tags line of a read-only row: its badge and, unless its week is finalized, the Restore button. */
export function ContributionRowRestriction({
  row,
  restriction,
  locale,
}: {
  row: ContributionListItem;
  restriction: NonNullable<ContributionRestriction>;
  locale: Locale;
}) {
  const { list } = getMessages(locale).contributions;
  const badges = {
    finalized: list.finalized,
    'goal-archived': list.restriction.goalArchived,
    'project-archived': list.restriction.projectArchived,
    'both-archived': list.restriction.bothArchived,
  };
  const target = restriction === 'goal-archived' ? 'goal' : 'project';

  return (
    <span className="data-table-tags mt-1.5">
      <span className="badge badge-neutral whitespace-nowrap">
        <Lock aria-hidden="true" className="size-3" />
        {badges[restriction]}
      </span>
      {restriction === 'finalized' ? null : (
        <ContributionRestoreAction key={target} row={row} target={target} />
      )}
    </span>
  );
}
