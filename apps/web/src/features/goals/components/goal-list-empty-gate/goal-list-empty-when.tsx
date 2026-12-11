'use client';

import type { ReactNode } from 'react';
import { useGoalListEmptyWhen } from '../../hooks/use-goal-list-empty-when';
import type { GoalListFilters } from '../../types';

/** Shows the empty block the server built only while the list says it is the right one (AC-3). */
export function GoalListEmptyWhen({
  filters,
  children,
}: {
  filters: GoalListFilters;
  children: ReactNode;
}) {
  return useGoalListEmptyWhen(filters) ? children : null;
}
