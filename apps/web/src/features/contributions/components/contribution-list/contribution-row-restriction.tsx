import type { Locale } from '@/features/i18n';
import type { ContributionListItem, ContributionRestriction } from '../../types';
import { ContributionRestrictionBadge } from '../contribution-restriction-badge';
import { ContributionRestoreAction } from './contribution-restore-action';

/** The tags line of a read-only row: its one badge and, for an archived row only, Restore. */
export function ContributionRowRestriction({
  row,
  restriction,
  locale,
}: {
  row: ContributionListItem;
  restriction: NonNullable<ContributionRestriction>;
  locale: Locale;
}) {
  const target = restriction === 'goal-archived' ? 'goal' : 'project';
  const isArchived = restriction.endsWith('archived');

  return (
    <span className="data-table-tags mt-1.5">
      <ContributionRestrictionBadge restriction={restriction} locale={locale} />
      {isArchived ? <ContributionRestoreAction key={target} row={row} target={target} /> : null}
    </span>
  );
}
