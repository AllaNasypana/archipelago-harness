import type { ReactElement } from 'react';
import type { Locale } from '@/features/i18n';
import { goalListEmptyKind } from '../utils/goal-list-empty-kind';
import { goalListHref } from '../utils/goal-list-href';
import { requireGoalListFilters } from '../utils/require-goal-list-filters';
import { requireGoals } from '../utils/require-goals';
import { requireHasAnyGoal } from '../utils/require-has-any-goal';
import { GoalListEmpty } from './goal-list-empty';
import { GoalListError } from './goal-list-error';
import { GoalListFilteredEmpty } from './goal-list-filtered-empty';
import { GoalTable } from './goal-table';

type GoalListGateProps = {
  locale: Locale;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Reads the Goals of the URL's filters on the server, so the client gets no token and no extra data. */
export async function GoalListGate({
  locale,
  searchParams,
}: GoalListGateProps): Promise<ReactElement> {
  const { filters, projects } = await requireGoalListFilters(locale, searchParams);
  const goals = await requireGoals(locale, filters);
  if (!goals || !projects) return <GoalListError />;
  if (goals.length > 0) {
    return (
      <GoalTable
        locale={locale}
        goals={goals}
        filters={filters}
        showArchivedBadge={filters.view === 'all'}
      />
    );
  }

  const clearHref = goalListHref(locale, { view: 'active' });
  const kind = goalListEmptyKind(filters);
  if (kind !== 'default')
    return <GoalListFilteredEmpty locale={locale} kind={kind} clearHref={clearHref} />;

  const hasAny = await requireHasAnyGoal(locale);
  if (hasAny === null) return <GoalListError />;
  return hasAny ? (
    <GoalListFilteredEmpty locale={locale} kind="filtered" clearHref={null} />
  ) : (
    <GoalListEmpty locale={locale} />
  );
}
