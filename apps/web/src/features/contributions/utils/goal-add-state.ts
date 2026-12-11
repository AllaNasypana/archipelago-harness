import type { GoalRead } from '@/lib/api/get-goal';
import type { GoalAddState } from '../types';

/** What the section heading offers (BR-010, BR-011): archived → nothing; Completed → the line; Active → the button. */
export function goalAddState(goal: GoalRead, today: string | null): GoalAddState {
  if (goal.archived || goal.project.archived) return 'none';
  if (goal.status === 'completed') return 'completed';
  return today === null ? 'none' : 'add';
}
