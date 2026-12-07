import { nameKey } from '../../../common/name.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import type { Priority } from '../../../common/priority.js';
import type { ProjectRepository, ProjectView } from './project-repository.js';

/** PRJ-AC-001: creates an Active Project in the caller's Workspace; the unique key alone rejects a duplicate Name (ADR-015). */
export class CreateProject {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly projects: ProjectRepository,
  ) {}

  execute(command: {
    userId: string;
    name: string;
    description: string | null;
    priority: Priority;
  }): Promise<ProjectView> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      return this.projects.create(
        {
          workspaceId,
          name: command.name,
          nameKey: nameKey(command.name),
          description: command.description,
          priority: command.priority,
        },
        tx,
      );
    });
  }
}
