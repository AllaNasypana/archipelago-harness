import { nameKey } from '../../../common/name.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import {
  assertWorkspaceResource,
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import {
  ProjectArchivedError,
  ProjectStaleWriteError,
} from '../domain/errors.js';
import type { Priority } from '../../../common/priority.js';
import type { ProjectRepository, ProjectView } from './project-repository.js';

/** FR-014: edits an Active Project of the caller's Workspace, conditional on `version` (ADR-012). */
export class UpdateProject {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly projects: ProjectRepository,
  ) {}

  execute(command: {
    userId: string;
    projectId: string;
    name: string;
    description: string | null;
    priority: Priority;
    version: number;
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
      const updated = await this.projects.update(
        {
          id: command.projectId,
          version: command.version,
          name: command.name,
          nameKey: nameKey(command.name),
          description: command.description,
          priority: command.priority,
        },
        tx,
      );
      if (updated) return updated;
      const current = await this.projects.findById(command.projectId, tx);
      if (current?.project.status === 'archived') {
        throw new ProjectArchivedError();
      }
      throw new ProjectStaleWriteError();
    });
  }
}
