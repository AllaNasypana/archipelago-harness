import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { RecordingHistory } from '../../../../test/support/week-use-case-fakes.js';
import { nameKey } from '../../../common/name.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import {
  CallerWorkspace,
  MembershipMissingError,
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import { WeekCalendar } from '../../weeks/contracts/index.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import {
  GoalDeadlineBeforeTodayError,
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
      archivedWithProject: false,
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
    now?: Date;
    /** Timezone entries of the Workspace; `[]` is a Workspace without one. */
    entries?: { timeZone: string; effectiveFromWeek: string }[];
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
  const history = new RecordingHistory({
    [workspaceId ?? 'ws-1']: options.entries ?? [
      { timeZone: 'UTC', effectiveFromWeek: '2000-01-03' },
    ],
  });
  const weekCalendar = new WeekCalendar(
    new FakeClock(options.now ?? new Date('2026-01-01T12:00:00.000Z')),
    history,
  );
  const useCase = new CreateGoal(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    projectReferences,
    goals,
    weekCalendar,
  );
  return { log, lookups, locks, goals, history, useCase };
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

const outcome = (promise: Promise<unknown>) =>
  promise.then(
    () => 'ok' as const,
    (error: unknown) => error,
  );

// Clock 2026-01-01T12:00Z, a UTC Workspace: today is 2026-01-01 (D-04-18).
describe('CreateGoal Deadline before today (AC-1, AC-2, AC-6)', () => {
  it.each([['2025-12-31'], ['1999-12-31'], ['0001-01-01']])(
    'refuses the past Deadline %s with GoalDeadlineBeforeTodayError and inserts nothing (AC-1)',
    async (deadline) => {
      const { goals, log, useCase } = setup();

      await expect(
        useCase.execute({ ...command, deadline }),
      ).rejects.toBeInstanceOf(GoalDeadlineBeforeTodayError);
      expect(goals.created).toEqual([]);
      expect(log).not.toContain('create');
    },
  );

  it.each([['2026-01-01'], ['2026-01-02'], ['9999-12-31'], ['2028-02-29']])(
    'creates the Goal with the Deadline %s, today or later (AC-1)',
    async (deadline) => {
      const { goals, useCase } = setup();

      await useCase.execute({ ...command, deadline });

      expect(goals.created[0]!.goal.deadline).toBe(deadline);
    },
  );

  it('reads today in the use case transaction, only for a Deadline (AC-1, AC-6)', async () => {
    const { history, lookups, useCase } = setup({ workspaceId: 'ws-9' });

    await useCase.execute(command);

    expect(history.listed.map((entry) => entry.workspaceId)).toEqual(['ws-9']);
    expect(history.listed[0]!.tx).toBe(lookups[0]!.tx);
  });

  it('does not read the timezone history for a null Deadline (AC-1)', async () => {
    const { goals, history, useCase } = setup();

    await useCase.execute({ ...command, deadline: null });

    expect(history.listed).toEqual([]);
    expect(goals.created).toHaveLength(1);
  });

  it('answers project_archived, not the Deadline refusal, for a past Deadline under an Archived Project (AC-2)', async () => {
    const { goals, history, useCase } = setup({ project: { archived: true } });

    const error = await outcome(
      useCase.execute({ ...command, deadline: '2025-12-31' }),
    );

    expect(error).toBeInstanceOf(GoalProjectArchivedError);
    expect(history.listed).toEqual([]);
    expect(goals.created).toEqual([]);
  });

  it.each([
    ['unknown Project', new WorkspaceResourceNotFoundError('project')],
    ['foreign Project', new WorkspaceAccessDeniedError()],
  ])(
    'rethrows the %s refusal, not the Deadline refusal, for a past Deadline (AC-2)',
    async (_n, failure) => {
      const { history, useCase } = setup({ project: failure });

      await expect(
        useCase.execute({ ...command, deadline: '2025-12-31' }),
      ).rejects.toBe(failure);
      expect(history.listed).toEqual([]);
    },
  );

  it('answers the Deadline refusal, not goal_name_taken, for a past Deadline and a taken name (AC-2)', async () => {
    const { goals, useCase } = setup();
    goals.failure = new GoalNameTakenError();

    const error = await outcome(
      useCase.execute({ ...command, deadline: '2025-12-31' }),
    );

    expect(error).toBeInstanceOf(GoalDeadlineBeforeTodayError);
    expect(goals.created).toEqual([]);
  });

  it('fails with a non-domain error for a Workspace without a timezone entry when a Deadline is set (AC-6)', async () => {
    const { goals, useCase } = setup({ entries: [] });

    const error = await outcome(useCase.execute(command));

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(GoalDeadlineBeforeTodayError);
    expect(goals.created).toEqual([]);
  });

  it('creates a Goal without a Deadline for a Workspace without a timezone entry (AC-6)', async () => {
    const { goals, useCase } = setup({ entries: [] });

    await useCase.execute({ ...command, deadline: null });

    expect(goals.created).toHaveLength(1);
  });
});
