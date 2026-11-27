import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { Priority } from '../domain/priority.js';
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
}
