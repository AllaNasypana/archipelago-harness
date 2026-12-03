import type { Priority } from '../../../common/priority.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';

export interface NewGoal {
  workspaceId: string;
  projectId: string;
  name: string;
  nameKey: string;
  description: string | null;
  priority: Priority;
  deadline: string | null;
}

export interface GoalView {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  priority: Priority;
  status: 'active' | 'completed';
  archived: boolean;
  progress: number;
  deadline: string | null;
  version: number;
  createdAt: Date;
}

export type GoalDetailsView = GoalView & {
  project: { id: string; name: string; archived: boolean };
};

// Port.
export abstract class GoalRepository {
  /** Inserts a Goal; rejects with `GoalNameTakenError` when `(projectId, nameKey)` exists. */
  abstract create(goal: NewGoal, tx: TransactionContext): Promise<GoalView>;

  /** By ID only: no Workspace and no archive filter; the owner stays beside the view. */
  abstract findById(
    id: string,
    tx: TransactionContext,
  ): Promise<{ workspaceId: string; goal: GoalView } | null>;
}
