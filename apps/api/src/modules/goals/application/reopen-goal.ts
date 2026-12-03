import type { Clock } from '../../../common/clock.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import {
  assertWorkspaceResource,
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import {
  GoalArchivedError,
  GoalProjectArchivedError,
} from '../domain/errors.js';
import type {
  GoalDetailsView,
  GoalRepository,
  GoalView,
} from './goal-repository.js';

/**
 * BR-010, FR-019: reopens a Completed, non-archived Goal of the caller's Workspace; progress kept. Mirror of `CompleteGoal`.
 * Already active: answered with no lock and no write (ADR-016 §4, D-03-27).
 */
export class ReopenGoal {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly goals: GoalRepository,
    private readonly projectReferences: ProjectReferences,
    private readonly clock: Clock,
  ) {}

  execute(command: {
    userId: string;
    goalId: string;
  }): Promise<GoalDetailsView> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const caller = { userId: command.userId, workspaceId };
      const found = await this.goals.findById(command.goalId, tx);
      assertWorkspaceResource({
        resourceType: 'goal',
        resource: found && {
          id: found.goal.id,
          ownerWorkspaceId: found.workspaceId,
        },
        caller,
      });
      const { projectId } = found!.goal;
      let goal = found!.goal;
      if (goal.status !== 'active') {
        const lock = await this.projectReferences.lockOfChild(
          { projectId, caller },
          tx,
        );
        if (lock.archived) throw new GoalProjectArchivedError();
        this.assertChangeable(goal);
        const changed = await this.goals.reopen(
          command.goalId,
          this.clock.now(),
          tx,
        );
        // A concurrent change won: the Project lock holds, so judge the re-read Goal again.
        goal = changed ?? (await this.goals.findById(command.goalId, tx))!.goal;
        if (!changed && goal.status !== 'active') this.assertChangeable(goal);
      }
      const project = await this.projectReferences.summaryOf(
        { projectId, caller },
        tx,
      );
      return { ...goal, project };
    });
  }

  private assertChangeable(goal: GoalView): void {
    if (goal.archived) throw new GoalArchivedError();
  }
}
