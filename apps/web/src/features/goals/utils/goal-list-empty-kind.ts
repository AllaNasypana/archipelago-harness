import type { GoalListFilters } from '../types';
import { hasGoalFilters } from './goal-list-href';

/** Which empty state an empty read shows: `archived` only for `view=archived` alone. */
export function goalListEmptyKind(filters: GoalListFilters): 'archived' | 'filtered' | 'default' {
  if (!hasGoalFilters(filters)) return 'default';
  const { view, ...others } = filters;
  const onlyView = Object.values(others).every((value) => value === undefined);
  return view === 'archived' && onlyView ? 'archived' : 'filtered';
}
