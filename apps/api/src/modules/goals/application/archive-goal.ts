import type { Clock } from '../../../common/clock.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import {
  assertWorkspaceResource,
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import { GoalProjectArchivedError } from '../domain/errors.js';
import type { GoalDetailsView, GoalRepository } from './goal-repository.js';

/**
 * FR-020, BR-009, BR-011: archives a Goal of the caller's Workspace, status and progress kept (BR-010). A repeat is a plain read (ADR-016 §4); a real change under an archived Project is refused; a concurrent loser matches 0 rows and answers the current Goal (ADR-012).
 */
export class ArchiveGoal {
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
      if (!goal.archived) {
        const lock = await this.projectReferences.lockOfChild(
          { projectId, caller },
          tx,
        );
        if (lock.archived) throw new GoalProjectArchivedError();
        const changed = await this.goals.archive(
          command.goalId,
          this.clock.now(),
          tx,
        );
        goal = changed ?? (await this.goals.findById(command.goalId, tx))!.goal;
      }
      const project = await this.projectReferences.summaryOf(
        { projectId, caller },
        tx,
      );
      return { ...goal, project };
    });
  }
}
