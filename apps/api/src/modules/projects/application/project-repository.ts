import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { Priority } from '../../../common/priority.js';
import type { ProjectStatusFilter } from '../domain/project-status-filter.js';
import type { ProjectCursor } from './project-cursor.js';

export interface NewProject {
  workspaceId: string;
  name: string;
  nameKey: string;
  description: string | null;
  priority: Priority;
}

export interface ProjectView {
  id: string;
  name: string;
  description: string | null;
  priority: Priority;
  status: 'active' | 'archived';
  version: number;
  createdAt: Date;
}

export interface ProjectChange {
  id: string;
  version: number;
  name: string;
  nameKey: string;
  description: string | null;
  priority: Priority;
}

// Port.
export abstract class ProjectRepository {
  /** Inserts a Project; rejects with `ProjectNameTakenError` when `(workspaceId, nameKey)` exists. */
  abstract create(
    project: NewProject,
    tx: TransactionContext,
  ): Promise<ProjectView>;

  /** Projects of one Workspace in the total order (priority, name, id), at most `take`, after the cursor tuple. */
  abstract list(
    query: {
      workspaceId: string;
      status: ProjectStatusFilter;
      after: ProjectCursor | null;
      take: number;
    },
    tx: TransactionContext,
  ): Promise<ProjectView[]>;

  /** By ID only: no Workspace and no archive filter; the owner stays beside the view. */
  abstract findById(
    id: string,
    tx: TransactionContext,
  ): Promise<{ workspaceId: string; project: ProjectView } | null>;

  /** Conditional write on `version` of an Active Project; `null` when no row matched; `ProjectNameTakenError` on a taken name key. */
  abstract update(
    change: ProjectChange,
    tx: TransactionContext,
  ): Promise<ProjectView | null>;

  /** Active -> Archived at `archivedAt`, `version` + 1; `null` when no Active row matched (already Archived or absent). */
  abstract archive(
    id: string,
    archivedAt: Date,
    tx: TransactionContext,
  ): Promise<ProjectView | null>;

  /** `findById`'s shape under `FOR UPDATE` in the caller's transaction (Archive / Restore). */
  abstract findForUpdate(
    id: string,
    tx: TransactionContext,
  ): Promise<{ workspaceId: string; project: ProjectView } | null>;

  /** By ID only, `FOR SHARE` in the caller's transaction (D-03-14); `null` when no row. */
  abstract findForShare(
    id: string,
    tx: TransactionContext,
  ): Promise<{ id: string; workspaceId: string; archived: boolean } | null>;

  /**
   * The given Projects ascending by ID, `FOR SHARE` in the caller's transaction; an unknown ID
   * yields no row.
   */
  abstract findManyForShare(
    ids: string[],
    tx: TransactionContext,
  ): Promise<{ id: string; workspaceId: string; archived: boolean }[]>;

  /** Id, name and archived state of the given Projects of one Workspace; no lock. Other IDs yield no row. */
  abstract findSummaries(
    ids: string[],
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<{ id: string; name: string; archived: boolean }[]>;

  /**
   * Id and priority of the Workspace's given Projects, any archive state, no lock; other IDs
   * yield no row.
   */
  abstract findPriorities(
    ids: string[],
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<{ id: string; priority: Priority }[]>;

  /** Id, name and priority of the Workspace's non-archived Projects, no lock, unpaged. */
  abstract findActive(
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<{ id: string; name: string; priority: Priority }[]>;

  /** Archived -> Active, `version` + 1; `null` when no Archived row matched. */
  abstract restore(
    id: string,
    tx: TransactionContext,
  ): Promise<ProjectView | null>;
}
