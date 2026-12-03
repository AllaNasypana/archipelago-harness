import type { Goal } from '@/lib/api/get-goal';
import type { BannerKind } from '../types';

/** Which Progress hint the Goal shows; read from the Goal, never computed (AGENTS.md §3.2). */
export function progressHint(goal: Goal): 'locked' | 'at-max' | null {
  if (goal.status === 'completed') return 'locked';
  const isOpen = !goal.archived && !goal.project.archived;
  return goal.progress === 100 && isOpen ? 'at-max' : null;
}

export function bannerKind(goal: Goal): BannerKind | null {
  if (goal.archived && goal.project.archived) return 'both-archived';
  if (goal.archived) return 'archived';
  if (goal.project.archived) return 'project-archived';
  return null;
}

/** Edit is offered for an Active or Completed Goal that is not archived and whose Project is not (BR-010). */
export function isGoalEditable(goal: Goal): boolean {
  return !goal.archived && !goal.project.archived;
}
