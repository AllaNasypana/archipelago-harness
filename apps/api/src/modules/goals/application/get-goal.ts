import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import {
  assertWorkspaceResource,
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import type { GoalDetailsView, GoalRepository } from './goal-repository.js';

/** FR-016, BR-010: one Goal in any state, with its Project summary, of the caller's Workspace (ADR-011). */
export class GetGoal {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly goals: GoalRepository,
    private readonly projectReferences: ProjectReferences,
  ) {}

  execute(command: {
    userId: string;
    goalId: string;
  }): Promise<GoalDetailsView> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const found = await this.goals.findById(command.goalId, tx);
      const caller = { userId: command.userId, workspaceId };
      assertWorkspaceResource({
        resourceType: 'goal',
        resource: found && {
          id: found.goal.id,
          ownerWorkspaceId: found.workspaceId,
        },
        caller,
      });
      const goal = found!.goal;
      const project = await this.projectReferences.summaryOf(
        { projectId: goal.projectId, caller },
        tx,
      );
      return { ...goal, project };
    });
  }
}
