import type { Page } from '../../../common/page.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import type { ProjectStatusFilter } from '../domain/project-status-filter.js';
import { formatProjectCursor, type ProjectCursor } from './project-cursor.js';
import type { ProjectRepository, ProjectView } from './project-repository.js';

/** FR-013: one page of the caller's Projects; reads one row beyond `limit` to know whether a next page exists (ADR-013). */
export class ListProjects {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly projects: ProjectRepository,
  ) {}

  execute(command: {
    userId: string;
    status: ProjectStatusFilter;
    limit: number;
    after: ProjectCursor | null;
  }): Promise<Page<ProjectView>> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const rows = await this.projects.list(
        {
          workspaceId,
          status: command.status,
          after: command.after,
          take: command.limit + 1,
        },
        tx,
      );
      const items = rows.slice(0, command.limit);
      const last = items.at(-1);
      const hasMore = rows.length > command.limit;
      return {
        items,
        nextCursor: hasMore && last ? formatProjectCursor(last) : null,
      };
    });
  }
}
