import type { TransactionContext } from '../../../common/unit-of-work.js';
import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { MembershipMissingError } from '../contracts/index.js';
import { CallerWorkspace } from './caller-workspace.js';
import { GetWorkspaceRevision } from './get-workspace-revision.js';
import type { WorkspaceRepository } from './workspace-repository.js';

function setup(revision = '42') {
  const log: CallLog = [];
  const lookups: { userId: string; tx: TransactionContext }[] = [];
  const reads: { workspaceId: string; tx: TransactionContext }[] = [];
  const workspaces = {
    findWorkspaceIdOf: (userId: string, tx: TransactionContext) => {
      lookups.push({ userId, tx });
      return Promise.resolve(userId === 'user-1' ? 'ws-1' : null);
    },
    revisionOf: (workspaceId: string, tx: TransactionContext) => {
      reads.push({ workspaceId, tx });
      return Promise.resolve(revision);
    },
  } as unknown as WorkspaceRepository;
  const useCase = new GetWorkspaceRevision(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    workspaces,
  );
  return { useCase, log, lookups, reads };
}

describe('GetWorkspaceRevision (AC-3)', () => {
  it('answers exactly { revision } for the caller Workspace (AC-3)', async () => {
    const { useCase } = setup('9007199254740993');

    await expect(useCase.execute({ userId: 'user-1' })).resolves.toEqual({
      revision: '9007199254740993',
    });
  });

  it('resolves the Workspace by userId and reads its revision in the same transaction, in one run (AC-3)', async () => {
    const { useCase, log, lookups, reads } = setup();

    await useCase.execute({ userId: 'user-1' });

    expect(log).toEqual(['uow.begin', 'uow.commit']);
    expect(lookups.map((entry) => entry.userId)).toEqual(['user-1']);
    expect(reads.map((entry) => entry.workspaceId)).toEqual(['ws-1']);
    expect(reads[0]!.tx).toBe(lookups[0]!.tx);
  });

  it('lets MembershipMissingError through and reads no revision (AC-3)', async () => {
    const { useCase, reads } = setup();

    await expect(
      useCase.execute({ userId: 'stranger' }),
    ).rejects.toBeInstanceOf(MembershipMissingError);
    expect(reads).toEqual([]);
  });
});
