import type { UnitOfWork } from '../../../common/unit-of-work.js';
import {
  assertWorkspaceResource,
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import type { ProjectRepository, ProjectView } from './project-repository.js';

/** FR-012: one Project, Active or Archived, of the caller's Workspace (ADR-011). */
export class GetProject {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly projects: ProjectRepository,
  ) {}

  execute(command: {
    userId: string;
    projectId: string;
  }): Promise<ProjectView> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const found = await this.projects.findById(command.projectId, tx);
      assertWorkspaceResource({
        resourceType: 'project',
        resource: found && {
          id: found.project.id,
          ownerWorkspaceId: found.workspaceId,
        },
        caller: { userId: command.userId, workspaceId },
      });
      return found!.project;
    });
  }
}
