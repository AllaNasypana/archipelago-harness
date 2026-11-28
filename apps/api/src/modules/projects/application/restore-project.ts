import type { UnitOfWork } from '../../../common/unit-of-work.js';
import {
  assertWorkspaceResource,
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import type { ProjectRepository, ProjectView } from './project-repository.js';

/** FR-015: restores a Project of the caller's Workspace; a repeat returns the current Project (ADR-016 §4). */
export class RestoreProject {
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
      const restored = await this.projects.restore(command.projectId, tx);
      if (restored) return restored;
      const current = await this.projects.findById(command.projectId, tx);
      return (current ?? found)!.project;
    });
  }
}
