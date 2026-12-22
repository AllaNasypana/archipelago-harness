import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import type { AffectedWeek, AffectedWeeks } from './affected-weeks.js';

/**
 * What Archive Project would do: its Goals left to archive and the plans
 * needing a review (D43, D45).
 */
export class GetProjectArchiveImpact {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly goals: GoalReferences,
    private readonly affectedWeeks: AffectedWeeks,
  ) {}

  execute(command: {
    userId: string;
    projectId: string;
  }): Promise<{ goalCount: number; weeks: AffectedWeek[] }> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const caller = { userId: command.userId, workspaceId };
      const unarchived = await this.goals.unarchivedOfProject(
        { projectId: command.projectId, caller },
        tx,
      );
      const completedIds = unarchived
        .filter((goal) => goal.completed)
        .map((goal) => goal.goalId);
      const completions =
        completedIds.length > 0
          ? await this.goals.latestCompletionsOf(
              { goalIds: completedIds, caller },
              tx,
            )
          : new Map<string, Date>();
      const { weeks } = await this.affectedWeeks.weeksOf(
        {
          caller,
          goals: unarchived.map((goal) => ({
            goalId: goal.goalId,
            archived: false,
            projectArchived: true,
            completed: goal.completed,
            latestCompletedAt: completions.get(goal.goalId) ?? null,
          })),
        },
        tx,
      );
      return { goalCount: unarchived.length, weeks };
    });
  }
}
