import type { Clock } from '../../../common/clock.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import type { AffectedWeek, AffectedWeeks } from './affected-weeks.js';

/** What Mark as Completed would do: the future plans needing a review (D45, WF-AC-42). */
export class GetGoalCompletionImpact {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly goals: GoalReferences,
    private readonly affectedWeeks: AffectedWeeks,
    private readonly clock: Clock,
  ) {}

  execute(command: { userId: string; goalId: string }): Promise<{
    weeks: AffectedWeek[];
    staysInCurrentWeek: boolean;
  }> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const caller = { userId: command.userId, workspaceId };
      const { goalId } = command;
      await this.goals.refOf({ goalId, caller }, tx);
      const summary = (
        await this.goals.summariesOf({ goalIds: [goalId], caller }, tx)
      ).get(goalId)!;
      // A Completed Goal keeps its recorded completion; an Active one is completed now.
      const latestCompletedAt = summary.completed
        ? ((
            await this.goals.latestCompletionsOf(
              { goalIds: [goalId], caller },
              tx,
            )
          ).get(goalId) ?? null)
        : this.clock.now();
      const { weeks, planWeekStarts, currentWeekStart } =
        await this.affectedWeeks.weeksOf(
          {
            caller,
            goals: [
              {
                goalId,
                archived: summary.archived,
                projectArchived: summary.project.archived,
                completed: true,
                latestCompletedAt,
              },
            ],
          },
          tx,
        );
      return {
        weeks,
        staysInCurrentWeek: planWeekStarts.includes(currentWeekStart),
      };
    });
  }
}
