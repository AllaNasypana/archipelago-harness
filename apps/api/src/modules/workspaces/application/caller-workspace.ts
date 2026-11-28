import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { WorkspaceRepository } from './workspace-repository.js';

/** Every registered user has a membership (C5); its absence is an invariant breach, not a client error. */
export class MembershipMissingError extends Error {}

/** ADR-011: the Workspace of the caller, resolved from the principal, never from the request. */
export class CallerWorkspace {
  constructor(private readonly workspaces: WorkspaceRepository) {}

  async of(
    userId: string,
    tx: TransactionContext,
  ): Promise<{ workspaceId: string }> {
    const workspaceId = await this.workspaces.findWorkspaceIdOf(userId, tx);
    if (workspaceId === null) throw new MembershipMissingError();
    return { workspaceId };
  }
}
