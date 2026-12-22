import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { Priority } from '../../../common/priority.js';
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

  /**
   * Resolves the Project of an existing child (a Goal always has one: missing is an invariant
   * breach, plain `Error`, `500`; foreign is `403`, ADR-011) and holds it `FOR SHARE` until `tx`
   * ends, so a concurrent Archive serializes with the child's write (D-03-14).
   */
  async lockOfChild(
    ref: {
      projectId: string;
      caller: { userId: string; workspaceId: string };
    },
    tx: TransactionContext,
  ): Promise<{ archived: boolean }> {
    const found = await this.projects.findForShare(ref.projectId, tx);
    if (!found) throw new Error(`Project ${ref.projectId} is missing`);
    assertWorkspaceResource({
      resourceType: 'project',
      resource: { id: found.id, ownerWorkspaceId: found.workspaceId },
      caller: ref.caller,
    });
    return { archived: found.archived };
  }

  /**
   * `lockOfChild` for many Projects: one statement holds them `FOR SHARE` in ascending ID; a
   * missing one is a plain `Error`, a foreign one `403`.
   */
  async lockOfChildren(
    ref: {
      projectIds: string[];
      caller: { userId: string; workspaceId: string };
    },
    tx: TransactionContext,
  ): Promise<ReadonlyMap<string, { archived: boolean }>> {
    if (ref.projectIds.length === 0) return new Map();
    const rows = await this.projects.findManyForShare(ref.projectIds, tx);
    const byId = new Map(rows.map((row) => [row.id, row]));
    for (const id of ref.projectIds) {
      const found = byId.get(id);
      if (!found) throw new Error(`Project ${id} is missing`);
      assertWorkspaceResource({
        resourceType: 'project',
        resource: { id, ownerWorkspaceId: found.workspaceId },
        caller: ref.caller,
      });
    }
    return new Map(rows.map((row) => [row.id, { archived: row.archived }]));
  }

  /** The Project's archive state, no lock; 404 unknown, 403 foreign (US-06-21-api). */
  async stateOf(
    ref: {
      projectId: string;
      caller: { userId: string; workspaceId: string };
    },
    tx: TransactionContext,
  ): Promise<{ archived: boolean }> {
    const found = await this.projects.findById(ref.projectId, tx);
    assertWorkspaceResource({
      resourceType: 'project',
      resource: found && {
        id: found.project.id,
        ownerWorkspaceId: found.workspaceId,
      },
      caller: ref.caller,
    });
    return { archived: found!.project.status === 'archived' };
  }

  /** The caller's Active Projects with their priority, no lock (US-06-03-api). */
  activeOf(
    ref: { caller: { userId: string; workspaceId: string } },
    tx: TransactionContext,
  ): Promise<{ id: string; name: string; priority: Priority }[]> {
    return this.projects.findActive(ref.caller.workspaceId, tx);
  }

  /**
   * Reads many Projects' name and state in one query, filtered by the caller's Workspace. A
   * missing or foreign ID is an invariant breach (a Goal always has its Project): plain `Error`,
   * `500`, no `403` — a list never answers `403` (ADR-011).
   */
  async summariesOf(
    ref: {
      projectIds: string[];
      caller: { userId: string; workspaceId: string };
    },
    tx: TransactionContext,
  ): Promise<
    ReadonlyMap<string, { id: string; name: string; archived: boolean }>
  > {
    if (ref.projectIds.length === 0) return new Map();
    const rows = await this.projects.findSummaries(
      ref.projectIds,
      ref.caller.workspaceId,
      tx,
    );
    const byId = new Map(rows.map((row) => [row.id, row]));
    for (const id of ref.projectIds) {
      if (!byId.has(id)) throw new Error(`Project ${id} is missing`);
    }
    return byId;
  }

  /**
   * The priority of each Project, no lock, any archive state; a missing or foreign ID is an
   * invariant breach (a Goal always has its Project): plain `Error`.
   */
  async prioritiesOf(
    ref: {
      projectIds: string[];
      caller: { userId: string; workspaceId: string };
    },
    tx: TransactionContext,
  ): Promise<ReadonlyMap<string, Priority>> {
    if (ref.projectIds.length === 0) return new Map();
    const rows = await this.projects.findPriorities(
      ref.projectIds,
      ref.caller.workspaceId,
      tx,
    );
    const byId = new Map(rows.map((row) => [row.id, row.priority]));
    for (const id of ref.projectIds) {
      if (!byId.has(id)) throw new Error(`Project ${id} is missing`);
    }
    return byId;
  }
}
