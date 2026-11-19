import type { TransactionContext } from '../../../common/unit-of-work.js';

// Port.
export abstract class WorkspaceRepository {
  /** Inserts a PERSONAL workspace and its OWNER membership for `ownerUserId`; returns the workspace id. */
  abstract createPersonal(
    ownerUserId: string,
    tx: TransactionContext,
  ): Promise<string>;
}
