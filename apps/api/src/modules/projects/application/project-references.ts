import type { TransactionContext } from '../../../common/unit-of-work.js';
import { assertWorkspaceResource } from '../../workspaces/contracts/index.js';
import type { ProjectRepository } from './project-repository.js';

/** What other modules may ask of a Project (D-02-02). */
export class ProjectReferences {
  constructor(private readonly projects: ProjectRepository) {}

  /**
   * Reads a Project's name and state without a lock. A Goal always has its Project, so a missing
   * one is an invariant breach (plain `Error`, `500`); a foreign one is `403` (ADR-011).
   */
  async summaryOf(
    ref: {
      projectId: string;
      caller: { userId: string; workspaceId: string };
    },
    tx: TransactionContext,
  ): Promise<{ id: string; name: string; archived: boolean }> {
    const found = await this.projects.findById(ref.projectId, tx);
    if (!found) throw new Error(`Project ${ref.projectId} is missing`);
    assertWorkspaceResource({
      resourceType: 'project',
      resource: { id: found.project.id, ownerWorkspaceId: found.workspaceId },
      caller: ref.caller,
    });
    return {
      id: found.project.id,
      name: found.project.name,
      archived: found.project.status === 'archived',
    };
  }

  /**
   * Resolves the parent of a new child (404 / 403 as ADR-011) and holds its row `FOR SHARE` until
   * `tx` ends, so a concurrent Archive serializes with the child's insert (D-03-14).
   */
  async lockForNewChild(
    ref: {
      projectId: string;
      caller: { userId: string; workspaceId: string };
    },
    tx: TransactionContext,
  ): Promise<{ archived: boolean }> {
    const found = await this.projects.findForShare(ref.projectId, tx);
    assertWorkspaceResource({
      resourceType: 'project',
      resource: found && { id: found.id, ownerWorkspaceId: found.workspaceId },
      caller: ref.caller,
    });
    return { archived: found!.archived };
  }
}
