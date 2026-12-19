import type { Clock } from '../../../common/clock.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { assertWorkspaceResource } from '../../workspaces/contracts/index.js';
import type { ProjectRepository, ProjectView } from './project-repository.js';

type Caller = { userId: string; workspaceId: string };
type ProjectRef = { projectId: string; caller: Caller };
type Outcome = { project: ProjectView; changed: boolean; at: Date };

/**
 * FR-015: the Project half of Archive and Restore. It locks the Project row, then reads the one
 * instant `at` (spec → Lock order). A repeat answers the current Project with `changed: false`
 * (ADR-016 §4).
 */
export class ProjectLifecycle {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly clock: Clock,
  ) {}

  archive(ref: ProjectRef, tx: TransactionContext): Promise<Outcome> {
    return this.change(ref, tx, (id, at) => this.projects.archive(id, at, tx));
  }

  restore(ref: ProjectRef, tx: TransactionContext): Promise<Outcome> {
    return this.change(ref, tx, (id) => this.projects.restore(id, tx));
  }

  private async change(
    ref: ProjectRef,
    tx: TransactionContext,
    write: (id: string, at: Date) => Promise<ProjectView | null>,
  ): Promise<Outcome> {
    const found = await this.projects.findForUpdate(ref.projectId, tx);
    assertWorkspaceResource({
      resourceType: 'project',
      resource: found && {
        id: found.project.id,
        ownerWorkspaceId: found.workspaceId,
      },
      caller: ref.caller,
    });
    const at = this.clock.now();
    const written = await write(ref.projectId, at);
    if (written) return { project: written, changed: true, at };
    const current = await this.projects.findById(ref.projectId, tx);
    return { project: (current ?? found)!.project, changed: false, at };
  }
}
