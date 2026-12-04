import 'server-only';
import type { GoalListFilters } from '../types';
import { readGoals } from './require-goals';

/** Starts the Goals read without waiting, so it overlaps another read; `requireGoals` reuses it. */
export function preloadGoals({ view, status, projectId, priority }: GoalListFilters): void {
  void readGoals(view, status, projectId, priority);
}
