import type { TransactionContext } from '../../../common/unit-of-work.js';
import { CallerWorkspace, MembershipMissingError } from './caller-workspace.js';
import type { WorkspaceRepository } from './workspace-repository.js';

const tx: TransactionContext = { kind: 'transaction' };

function setup(found: string | null) {
  const lookups: { userId: string; tx: TransactionContext }[] = [];
  const repository = {
    findWorkspaceIdOf: (userId: string, context: TransactionContext) => {
      lookups.push({ userId, tx: context });
      return Promise.resolve(found);
    },
  } as unknown as WorkspaceRepository;
  return { lookups, callerWorkspace: new CallerWorkspace(repository) };
}

describe('CallerWorkspace (ADR-011)', () => {
  it("answers the user's Workspace inside the given transaction (AC-1)", async () => {
    const { lookups, callerWorkspace } = setup('ws-1');

    await expect(callerWorkspace.of('user-1', tx)).resolves.toEqual({
      workspaceId: 'ws-1',
    });
    expect(lookups).toEqual([{ userId: 'user-1', tx }]);
  });

  it('rejects with MembershipMissingError when the user has no membership (AC-1, R8)', async () => {
    const { callerWorkspace } = setup(null);

    await expect(callerWorkspace.of('user-1', tx)).rejects.toBeInstanceOf(
      MembershipMissingError,
    );
  });
});
