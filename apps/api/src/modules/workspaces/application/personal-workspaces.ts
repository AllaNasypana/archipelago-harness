import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { WorkspaceRepository } from './workspace-repository.js';

/** Provisions a user's personal Workspace inside the caller's transaction (BR-001, D-01-27). */
export class PersonalWorkspaces {
  constructor(private readonly workspaces: WorkspaceRepository) {}

  async createPersonal(
    userId: string,
    tx: TransactionContext,
  ): Promise<{ workspaceId: string }> {
    return {
      workspaceId: await this.workspaces.createPersonal(userId, tx),
    };
  }
}
