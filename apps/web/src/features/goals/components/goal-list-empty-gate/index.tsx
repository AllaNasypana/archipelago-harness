import type { ReactElement } from 'react';
import type { Locale } from '@/features/i18n';
import { goalListEmptyKind } from '../../utils/goal-list-empty-kind';
import { goalListHref } from '../../utils/goal-list-href';
import { requireGoalListFilters } from '../../utils/require-goal-list-filters';
import { requireHasAnyGoal } from '../../utils/require-has-any-goal';
import { GoalListEmpty } from './goal-list-empty';
import { GoalListEmptyWhen } from './goal-list-empty-when';
import { GoalListError } from '../goal-list-error';
import { GoalListFilteredEmpty } from './goal-list-filtered-empty';

type GoalListEmptyGateProps = {
  locale: Locale;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * The empty block of the Goals List, built for the URL's filters. The client list decides whether
 * it shows: only when its own key has those filters and an empty first page (D-03-43).
 */
export async function GoalListEmptyGate({
  locale,
  searchParams,
}: GoalListEmptyGateProps): Promise<ReactElement> {
  const { filters, parsed } = await requireGoalListFilters(locale, searchParams);
  const kind = goalListEmptyKind(filters);
  const hasAny = kind === 'default' ? await requireHasAnyGoal(locale) : null;

  return (
    <GoalListEmptyWhen filters={parsed}>
      {kind !== 'default' ? (
        <GoalListFilteredEmpty
          locale={locale}
          kind={kind}
          clearHref={goalListHref(locale, { view: 'active' })}
        />
      ) : hasAny === null ? (
        <GoalListError />
      ) : hasAny ? (
        <GoalListFilteredEmpty locale={locale} kind="filtered" clearHref={null} />
      ) : (
        <GoalListEmpty locale={locale} />
      )}
    </GoalListEmptyWhen>
  );
}
