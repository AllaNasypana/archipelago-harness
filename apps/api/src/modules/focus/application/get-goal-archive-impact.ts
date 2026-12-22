import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import type { AffectedWeek, AffectedWeeks } from './affected-weeks.js';

/** What Archive Goal would do: the plans needing a review afterwards (D45, D-06-31). */
export class GetGoalArchiveImpact {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly goals: GoalReferences,
    private readonly affectedWeeks: AffectedWeeks,
  ) {}

  execute(command: {
    userId: string;
    goalId: string;
  }): Promise<{ weeks: AffectedWeek[] }> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const caller = { userId: command.userId, workspaceId };
      const { goalId } = command;
      await this.goals.refOf({ goalId, caller }, tx);
      const summary = (
        await this.goals.summariesOf({ goalIds: [goalId], caller }, tx)
      ).get(goalId)!;
      const completions = summary.completed
        ? await this.goals.latestCompletionsOf(
            { goalIds: [goalId], caller },
            tx,
          )
        : new Map<string, Date>();
      const { weeks } = await this.affectedWeeks.weeksOf(
        {
          caller,
          goals: [
            {
              goalId,
              archived: true,
              projectArchived: summary.project.archived,
              completed: summary.completed,
              latestCompletedAt: completions.get(goalId) ?? null,
            },
          ],
        },
        tx,
      );
      return { weeks };
    });
  }
}
