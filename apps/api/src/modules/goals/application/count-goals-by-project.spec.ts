import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { CallerWorkspace } from '../../workspaces/application/caller-workspace.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import { CountGoalsByProject } from './count-goals-by-project.js';
import {
  GoalRepository,
  type GoalView,
  type ProjectGoalCount,
} from './goal-repository.js';

const P1 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const P2 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c22';

class FakeGoalRepository extends GoalRepository {
  priorityAndProgressOf() {
    return Promise.reject(new Error('unused'));
  }

  archiveWithProject() {
    return Promise.reject(new Error('unused'));
  }

  restoreWithProject() {
    return Promise.reject(new Error('unused'));
  }

  unarchivedOfProject() {
    return Promise.reject(new Error('unused'));
  }

  prioritiesOf() {
    return Promise.reject(new Error('unused'));
  }

  latestCompletionsOf() {
    return Promise.reject(new Error('unused'));
  }

  eligibleIn() {
    return Promise.reject(new Error('unused'));
  }

  idsOfProject() {
    return Promise.reject(new Error('unused'));
  }
  summariesOf() {
    return Promise.reject(new Error('unused'));
  }
  findRefsByIds() {
    return Promise.reject(new Error('unused'));
  }

  findManyForShare() {
    return Promise.reject(new Error('unused'));
  }

  findForShare() {
    return Promise.reject(new Error('unused'));
  }

  setProgress() {
    return Promise.reject(new Error('unused'));
  }

  appendProgressEvent() {
    return Promise.reject(new Error('unused'));
  }

  transitionsOf() {
    return Promise.reject(new Error('unused'));
  }

  goalIdsWithProgressIn() {
    return Promise.reject(new Error('unused'));
  }

  startAndEndProgressOf() {
    return Promise.reject(new Error('unused'));
  }

  progressEventPageOf() {
    return Promise.reject(new Error('unused'));
  }

  readonly calls: { workspaceId: string; tx: TransactionContext }[] = [];
  rows: ProjectGoalCount[] = [];

  constructor(private readonly log: CallLog) {
    super();
  }

  countByProject(workspaceId: string, tx: TransactionContext) {
    this.log.push('countByProject');
    this.calls.push({ workspaceId, tx });
    return Promise.resolve(this.rows);
  }

  archive(): Promise<GoalView | null> {
    return Promise.reject(new Error('unused'));
  }

  complete(): Promise<GoalView | null> {
    return Promise.reject(new Error('unused'));
  }

  reopen(): Promise<GoalView | null> {
    return Promise.reject(new Error('unused'));
  }

  restore(): Promise<GoalView | null> {
    return Promise.reject(new Error('unused'));
  }

  update(): Promise<GoalView | null> {
    return Promise.reject(new Error('unused'));
  }

  create(): Promise<GoalView> {
    return Promise.reject(new Error('unused'));
  }

  findById(): Promise<{ workspaceId: string; goal: GoalView } | null> {
    return Promise.reject(new Error('unused'));
  }

  list(): Promise<GoalView[]> {
    return Promise.reject(new Error('unused'));
  }
}

function setup(workspaceId = 'ws-1') {
  const log: CallLog = [];
  const lookups: { userId: string; tx: TransactionContext }[] = [];
  const workspaces = {
    findWorkspaceIdOf: (userId: string, tx: TransactionContext) => {
      log.push('findWorkspaceIdOf');
      lookups.push({ userId, tx });
      return Promise.resolve(workspaceId);
    },
  } as unknown as WorkspaceRepository;
  const goals = new FakeGoalRepository(log);
  const useCase = new CountGoalsByProject(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    goals,
  );
  return { log, lookups, goals, useCase };
}

describe('CountGoalsByProject (US-03-09-api, AC-1 to AC-3)', () => {
  it('looks up the Workspace, then counts, in one transaction (AC-1, AC-3)', async () => {
    const { log, useCase } = setup();

    await useCase.execute({ userId: 'user-1' });

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'countByProject',
      'uow.commit',
    ]);
  });

  it('passes the Workspace of the user and the same transaction to the repository (AC-3)', async () => {
    const { lookups, goals, useCase } = setup('ws-9');

    await useCase.execute({ userId: 'user-7' });

    expect(lookups.map((entry) => entry.userId)).toEqual(['user-7']);
    expect(goals.calls).toHaveLength(1);
    expect(goals.calls[0]!.workspaceId).toBe('ws-9');
    expect(goals.calls[0]!.tx).toBe(lookups[0]!.tx);
  });

  it('returns the repository rows unchanged (AC-1)', async () => {
    const { goals, useCase } = setup();
    goals.rows = [
      { projectId: P1, goalCount: 3 },
      { projectId: P2, goalCount: 1 },
    ];

    await expect(useCase.execute({ userId: 'user-1' })).resolves.toEqual([
      { projectId: P1, goalCount: 3 },
      { projectId: P2, goalCount: 1 },
    ]);
  });

  it('returns [] when no Project has a Goal (AC-2, AC-3)', async () => {
    const { useCase } = setup();

    await expect(useCase.execute({ userId: 'user-1' })).resolves.toEqual([]);
  });
});
