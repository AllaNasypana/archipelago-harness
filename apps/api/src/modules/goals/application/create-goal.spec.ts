import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { nameKey } from '../../../common/name.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import {
  CallerWorkspace,
  MembershipMissingError,
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import {
  GoalNameTakenError,
  GoalProjectArchivedError,
} from '../domain/errors.js';
import { CreateGoal } from './create-goal.js';
import {
  GoalRepository,
  type GoalView,
  type ProjectGoalCount,
  type NewGoal,
} from './goal-repository.js';

const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';

class FakeGoalRepository extends GoalRepository {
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

  list(): Promise<GoalView[]> {
    return Promise.reject(new Error('unused'));
  }

  readonly created: { goal: NewGoal; tx: TransactionContext }[] = [];
  failure: Error | null = null;

  constructor(private readonly log: CallLog) {
    super();
  }

  countByProject(): Promise<ProjectGoalCount[]> {
    return Promise.reject(new Error('unused'));
  }

  findById(): Promise<{ workspaceId: string; goal: GoalView } | null> {
    return Promise.reject(new Error('unused'));
  }

  create(goal: NewGoal, tx: TransactionContext): Promise<GoalView> {
    this.log.push('create');
    this.created.push({ goal, tx });
    if (this.failure) return Promise.reject(this.failure);
    return Promise.resolve({
      id: 'goal-1',
      projectId: goal.projectId,
      name: goal.name,
      description: goal.description,
      priority: goal.priority,
      status: 'active',
      archived: false,
      progress: 0,
      deadline: goal.deadline,
      version: 1,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
  }
}

function setup(
  options: {
    workspaceId?: string | null;
    project?: { archived: boolean } | Error;
  } = {},
) {
  const log: CallLog = [];
  const workspaceId =
    options.workspaceId === undefined ? 'ws-1' : options.workspaceId;
  const project = options.project ?? { archived: false };
  const lookups: { userId: string; tx: TransactionContext }[] = [];
  const locks: {
    ref: {
      projectId: string;
      caller: { userId: string; workspaceId: string };
    };
    tx: TransactionContext;
  }[] = [];
  const workspaces = {
    findWorkspaceIdOf: (userId: string, tx: TransactionContext) => {
      log.push('findWorkspaceIdOf');
      lookups.push({ userId, tx });
      return Promise.resolve(workspaceId);
    },
  } as unknown as WorkspaceRepository;
  const projectReferences = {
    lockForNewChild: (
      ref: (typeof locks)[number]['ref'],
      tx: TransactionContext,
    ) => {
      log.push('lockForNewChild');
      locks.push({ ref, tx });
      return project instanceof Error
        ? Promise.reject(project)
        : Promise.resolve(project);
    },
  } as unknown as ProjectReferences;
  const goals = new FakeGoalRepository(log);
  const useCase = new CreateGoal(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    projectReferences,
    goals,
  );
  return { log, lookups, locks, goals, useCase };
}

const command = {
  userId: 'user-1',
  projectId: PROJECT_ID,
  name: 'Здоров’я',
  description: 'Notes',
  priority: 'P2' as const,
  deadline: '2026-06-15',
};

describe('CreateGoal (AC-1, AC-5, AC-7)', () => {
  it("creates the Goal in the caller's Workspace with the name key (AC-1, AC-7)", async () => {
    const { goals, useCase } = setup({ workspaceId: 'ws-9' });

    const view = await useCase.execute(command);

    expect(goals.created.map((entry) => entry.goal)).toEqual([
      {
        workspaceId: 'ws-9',
        projectId: PROJECT_ID,
        name: 'Здоров’я',
        nameKey: nameKey('Здоров’я'),
        description: 'Notes',
        priority: 'P2',
        deadline: '2026-06-15',
      },
    ]);
    expect(view).toMatchObject({
      id: 'goal-1',
      projectId: PROJECT_ID,
      status: 'active',
      archived: false,
      progress: 0,
      version: 1,
    });
  });

  it('passes a null Description and a null Deadline on as null (AC-1)', async () => {
    const { goals, useCase } = setup();

    await useCase.execute({ ...command, description: null, deadline: null });

    expect(goals.created[0]!.goal).toMatchObject({
      description: null,
      deadline: null,
    });
  });

  it('resolves the Workspace, locks the Project for the caller, then inserts, in one transaction (AC-5, AC-7)', async () => {
    const { log, lookups, locks, goals, useCase } = setup({
      workspaceId: 'ws-9',
    });

    await useCase.execute(command);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'lockForNewChild',
      'create',
      'uow.commit',
    ]);
    expect(lookups.map((lookup) => lookup.userId)).toEqual(['user-1']);
    expect(locks.map((lock) => lock.ref)).toEqual([
      {
        projectId: PROJECT_ID,
        caller: { userId: 'user-1', workspaceId: 'ws-9' },
      },
    ]);
    expect(locks[0]!.tx).toBe(lookups[0]!.tx);
    expect(goals.created[0]!.tx).toBe(lookups[0]!.tx);
  });

  it.each([
    ['unknown Project', new WorkspaceResourceNotFoundError('project')],
    ['foreign Project', new WorkspaceAccessDeniedError()],
  ])(
    'rethrows the %s refusal unchanged and inserts nothing (AC-5)',
    async (_n, failure) => {
      const { goals, useCase } = setup({ project: failure });

      await expect(useCase.execute(command)).rejects.toBe(failure);
      expect(goals.created).toEqual([]);
    },
  );

  it('throws GoalProjectArchivedError for an Archived Project and inserts nothing (AC-5)', async () => {
    const { log, goals, useCase } = setup({ project: { archived: true } });

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      GoalProjectArchivedError,
    );
    expect(goals.created).toEqual([]);
    expect(log).not.toContain('create');
  });

  it('rethrows MembershipMissingError before the Project is read (AC-7)', async () => {
    const { locks, goals, useCase } = setup({ workspaceId: null });

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      MembershipMissingError,
    );
    expect(locks).toEqual([]);
    expect(goals.created).toEqual([]);
  });

  it('rethrows GoalNameTakenError unchanged, with no pre-check (AC-3)', async () => {
    const { goals, useCase } = setup();
    const failure = new GoalNameTakenError();
    goals.failure = failure;

    await expect(useCase.execute(command)).rejects.toBe(failure);
  });
});
