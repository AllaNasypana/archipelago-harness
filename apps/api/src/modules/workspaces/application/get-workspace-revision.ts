import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { CallerWorkspace } from './caller-workspace.js';
import type { WorkspaceRepository } from './workspace-repository.js';

/** D-05-20: the revision of the caller's Workspace, as decimal text (read only, ADR-011). */
export class GetWorkspaceRevision {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly workspaces: WorkspaceRepository,
  ) {}

  execute(command: { userId: string }): Promise<{ revision: string }> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      return { revision: await this.workspaces.revisionOf(workspaceId, tx) };
    });
  }
}
