import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import type { GoalRepository, ProjectGoalCount } from './goal-repository.js';

/** FR-013: the number of Goals of each Project of the caller's Workspace, every Goal counted. */
export class CountGoalsByProject {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly goals: GoalRepository,
  ) {}

  execute(command: { userId: string }): Promise<ProjectGoalCount[]> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      return this.goals.countByProject(workspaceId, tx);
    });
  }
}
