import type { TransactionContext } from '../../../common/unit-of-work.js';

// Port.
export abstract class WorkspaceRepository {
  /** Inserts a PERSONAL workspace and its OWNER membership for `ownerUserId`; returns the workspace id. */
  abstract createPersonal(
    ownerUserId: string,
    tx: TransactionContext,
  ): Promise<string>;

  /** The Workspace id of `userId`'s membership, or `null`. */
  abstract findWorkspaceIdOf(
    userId: string,
    tx: TransactionContext,
  ): Promise<string | null>;

  /** The decimal text of the Workspace's `revision` counter (D-05-20). */
  abstract revisionOf(
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<string>;
}
