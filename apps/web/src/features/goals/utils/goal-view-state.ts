import type { Goal, GoalRead } from '@/lib/api/get-goal';
import type { BannerKind, GoalListItem } from '../types';

/** Which Progress hint the Goal shows; read from the Goal, never computed (AGENTS.md §3.2). */
export function progressHint(goal: Goal): 'locked' | 'at-max' | null {
  if (goal.status === 'completed') return 'locked';
  const isOpen = !goal.archived && !goal.project.archived;
  return goal.progress === 100 && isOpen ? 'at-max' : null;
}

export function bannerKind(
  goal: Pick<GoalRead, 'archived' | 'archivedWithProject' | 'project'>,
): BannerKind | null {
  if (goal.archived && goal.project.archived) {
    return goal.archivedWithProject ? 'archived-with-project' : 'both-archived';
  }
  if (goal.archived) return 'archived';
  if (goal.project.archived) return 'project-archived';
  return null;
}

/** Edit is offered for an Active or Completed Goal that is not archived and whose Project is not (BR-010). */
export function isGoalEditable(goal: GoalListItem): boolean {
  return !goal.archived && !goal.project.archived;
}

/** Mark as Completed is offered for an Active Goal at 100% that can be edited (BR-010, FR-019). */
export function canCompleteGoal(goal: Goal): boolean {
  return goal.status === 'active' && goal.progress === 100 && isGoalEditable(goal);
}

/** Reopen is offered for a Completed Goal that can be edited (BR-010). */
export function canReopenGoal(goal: Goal): boolean {
  return goal.status === 'completed' && isGoalEditable(goal);
}

/** Update Progress is offered for an Active Goal that can be edited (BR-010, PRG-AC-22). */
export function canUpdateGoalProgress(goal: Goal): boolean {
  return goal.status === 'active' && isGoalEditable(goal);
}
