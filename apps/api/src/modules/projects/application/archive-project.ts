import type { Clock } from '../../../common/clock.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import {
  assertWorkspaceResource,
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import type { ProjectRepository, ProjectView } from './project-repository.js';

/** FR-015: archives a Project of the caller's Workspace; a repeat returns the current Project (ADR-016 §4). */
export class ArchiveProject {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly projects: ProjectRepository,
    private readonly clock: Clock,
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
      const archived = await this.projects.archive(
        command.projectId,
        this.clock.now(),
        tx,
      );
      if (archived) return archived;
      const current = await this.projects.findById(command.projectId, tx);
      return (current ?? found)!.project;
    });
  }
}
