import type { UnitOfWork } from '../../common/unit-of-work.js';
import type { GoalArchiving } from '../../modules/goals/contracts/index.js';
import type {
  ProjectLifecycle,
  ProjectView,
} from '../../modules/projects/contracts/index.js';
import type { CallerWorkspace } from '../../modules/workspaces/contracts/index.js';

/**
 * FR-015, BR-009 D43: archives a Project and its Goals in one Unit of Work; reads no Clock, the
 * Project half returns the instant.
 */
export class ArchiveProject {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly projects: ProjectLifecycle,
    private readonly goals: GoalArchiving,
  ) {}

  execute(command: {
    userId: string;
    projectId: string;
  }): Promise<ProjectView> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const ref = {
        projectId: command.projectId,
        caller: { userId: command.userId, workspaceId },
      };
      const { project, changed, at } = await this.projects.archive(ref, tx);
      if (changed) await this.goals.archiveWithProject(ref, at, tx);
      return project;
    });
  }
}
