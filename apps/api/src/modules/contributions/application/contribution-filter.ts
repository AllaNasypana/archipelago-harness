import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import type { WeekCalendar } from '../../weeks/contracts/index.js';

/**
 * The filter shared by the list and the total (FR-023): the current week when no date is given,
 * and `projectId`/`goalId` as the Goals they select, both applied (D-04-06). `goalIds` `[]` matches nothing.
 */
export async function resolveContributionFilter(
  ports: { goals: GoalReferences; calendar: WeekCalendar },
  input: {
    workspaceId: string;
    caller: { userId: string; workspaceId: string };
    tx: TransactionContext;
    from: string | null;
    to: string | null;
    projectId: string | null;
    goalId: string | null;
  },
): Promise<{
  from: string | null;
  to: string | null;
  goalIds: string[] | null;
}> {
  const { workspaceId, caller, tx } = input;
  let { from, to } = input;
  if (from === null && to === null) {
    const week = await ports.calendar.currentWeek(workspaceId, tx);
    from = week.weekStart;
    to = week.weekEnd;
  }

  let goalIds: string[] | null = null;
  if (input.projectId !== null) {
    const ofProject = await ports.goals.idsOfProject(
      { projectId: input.projectId, caller },
      tx,
    );
    goalIds =
      input.goalId === null
        ? ofProject
        : ofProject.filter((id) => id === input.goalId);
  } else if (input.goalId !== null) {
    goalIds = [input.goalId];
  }
  return { from, to, goalIds };
}
