import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { Caller } from './goal-references.js';
import type { GoalRepository } from './goal-repository.js';

type ProjectRef = { projectId: string; caller: Caller };

/**
 * BR-009 D43: archives, or restores, the Goals of one Project of the caller's Workspace together
 * with it. The workflow holds the Project row first (lock order, spec → Lock order).
 */
export class GoalArchiving {
  constructor(private readonly goals: GoalRepository) {}

  /** Every non-archived Goal of the Project; returns the IDs changed. */
  archiveWithProject(
    ref: ProjectRef,
    at: Date,
    tx: TransactionContext,
  ): Promise<string[]> {
    return this.goals.archiveWithProject(
      ref.projectId,
      ref.caller.workspaceId,
      at,
      tx,
    );
  }

  /** Only the Goals archived with the Project (PRJ-BR-018); returns the IDs changed. */
  restoreWithProject(
    ref: ProjectRef,
    at: Date,
    tx: TransactionContext,
  ): Promise<string[]> {
    return this.goals.restoreWithProject(
      ref.projectId,
      ref.caller.workspaceId,
      at,
      tx,
    );
  }
}
