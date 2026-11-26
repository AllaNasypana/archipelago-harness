import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { Priority } from '../domain/priority.js';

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

// Port.
export abstract class ProjectRepository {
  /** Inserts a Project; rejects with `ProjectNameTakenError` when `(workspaceId, nameKey)` exists. */
  abstract create(
    project: NewProject,
    tx: TransactionContext,
  ): Promise<ProjectView>;
}
