import type { ReactElement } from 'react';
import type { Locale } from '@/features/i18n';
import { requireGoalListFilters } from '../../utils/require-goal-list-filters';
import { requireNoGoalsYet } from '../../utils/require-no-goals-yet';
import { GoalFilterBar } from '../goal-filter-bar';

type GoalFilterGateProps = {
  locale: Locale;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * The filter row; absent only when the Workspace has no Goal ("No goals yet"). A failed Projects
 * read leaves no options.
 */
export async function GoalFilterGate({
  locale,
  searchParams,
}: GoalFilterGateProps): Promise<ReactElement | null> {
  const { filters, projects } = await requireGoalListFilters(locale, searchParams);
  if ((await requireNoGoalsYet(locale, filters)) === true) return null;
  return <GoalFilterBar projects={projects ?? []} />;
}
