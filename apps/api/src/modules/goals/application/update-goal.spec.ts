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
  GoalArchivedError,
  GoalDeadlineBeforeTodayError,
  GoalNameTakenError,
  GoalProjectArchivedError,
  GoalStaleWriteError,
} from '../domain/errors.js';
import {
  GoalRepository,
  type GoalView,
  type ProjectGoalCount,
  type UpdateGoalFields,
} from './goal-repository.js';
import { UpdateGoal } from './update-goal.js';

const GOAL_ID = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';

const view = (overrides: Partial<GoalView> = {}): GoalView => ({
  id: GOAL_ID,
  projectId: PROJECT_ID,
  name: 'Run',
  description: 'Old',
  priority: 'P2',
  status: 'active',
  archived: false,
  archivedWithProject: false,
  progress: 40,
  deadline: '2026-06-15',
  version: 4,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  ...overrides,
});

type Found = { workspaceId: string; goal: GoalView } | null;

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

  readonly finds: { id: string; tx: TransactionContext }[] = [];
  readonly updates: { fields: UpdateGoalFields; tx: TransactionContext }[] = [];
  /** Answers of consecutive `findById` calls; the last one repeats. */
  findAnswers: Found[] = [];
  /** When set, `update` answers it; otherwise it behaves like the guarded UPDATE. */
  forcedUpdate: GoalView | null | undefined = undefined;
  updateFailure: Error | null = null;

  constructor(private readonly log: CallLog) {
    super();
  }

  create(): Promise<GoalView> {
    return Promise.reject(new Error('unused'));
  }

  list(): Promise<GoalView[]> {
    return Promise.reject(new Error('unused'));
  }

  countByProject(): Promise<ProjectGoalCount[]> {
    return Promise.reject(new Error('unused'));
  }

  findById(id: string, tx: TransactionContext) {
    this.log.push('findById');
    this.finds.push({ id, tx });
    const index = Math.min(this.finds.length, this.findAnswers.length) - 1;
    return Promise.resolve(this.findAnswers[index] ?? null);
  }

  update(fields: UpdateGoalFields, tx: TransactionContext) {
    this.log.push('update');
    this.updates.push({ fields, tx });
    if (this.updateFailure) return Promise.reject(this.updateFailure);
    if (this.forcedUpdate !== undefined)
      return Promise.resolve(this.forcedUpdate);
    const stored = this.findAnswers[0]?.goal;
    if (!stored || stored.archived || stored.version !== fields.version)
      return Promise.resolve(null);
    return Promise.resolve({
      ...stored,
      name: fields.name,
      description: fields.description,
      priority: fields.priority,
      deadline: fields.deadline,
      version: stored.version + 1,
    });
  }
}

function setup(
  options: {
    workspaceId?: string | null;
    goal?: Partial<GoalView> | null;
    owner?: string;
    projectArchived?: boolean;
    lockFailure?: Error;
    now?: Date;
    /** Timezone entries of the Workspace; `[]` is a Workspace without one. */
    entries?: { timeZone: string; effectiveFromWeek: string }[];
  } = {},
) {
  const log: CallLog = [];
  const workspaceId =
    options.workspaceId === undefined ? 'ws-1' : options.workspaceId;
  const lookups: { userId: string; tx: TransactionContext }[] = [];
  const locks: {
    ref: {
      projectId: string;
      caller: { userId: string; workspaceId: string };
    };
    tx: TransactionContext;
  }[] = [];
  const summaries: { projectId: string; tx: TransactionContext }[] = [];
  const workspaces = {
    findWorkspaceIdOf: (userId: string, tx: TransactionContext) => {
      log.push('findWorkspaceIdOf');
      lookups.push({ userId, tx });
      return Promise.resolve(workspaceId);
    },
  } as unknown as WorkspaceRepository;
  const projectReferences = {
    lockOfChild: (
      ref: (typeof locks)[number]['ref'],
      tx: TransactionContext,
    ) => {
      log.push('lockOfChild');
      locks.push({ ref, tx });
      return options.lockFailure
        ? Promise.reject(options.lockFailure)
        : Promise.resolve({ archived: options.projectArchived ?? false });
    },
    summaryOf: (ref: { projectId: string }, tx: TransactionContext) => {
      log.push('summaryOf');
      summaries.push({ projectId: ref.projectId, tx });
      return Promise.resolve({
        id: ref.projectId,
        name: 'Health',
        archived: false,
      });
    },
  } as unknown as ProjectReferences;
  const goals = new FakeGoalRepository(log);
  goals.findAnswers =
    options.goal === null
      ? [null]
      : [
          {
            workspaceId: options.owner ?? 'ws-1',
            goal: view(options.goal ?? {}),
          },
        ];
  const history = new RecordingHistory({
    [workspaceId ?? 'ws-1']: options.entries ?? [
      { timeZone: 'UTC', effectiveFromWeek: '2000-01-03' },
    ],
  });
  const useCase = new UpdateGoal(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    goals,
    projectReferences,
    new WeekCalendar(
      new FakeClock(options.now ?? new Date('2026-01-01T12:00:00.000Z')),
      history,
    ),
  );
  return { log, lookups, locks, summaries, goals, history, useCase };
}

const command = {
  userId: 'user-1',
  goalId: GOAL_ID,
  name: 'Здоров’я',
  description: 'Notes',
  priority: 'P1' as const,
  deadline: '2026-07-01',
  version: 4,
};

const outcome = (promise: Promise<unknown>) =>
  promise.then(
    () => 'ok' as const,
    (error: unknown) => error,
  );

describe('UpdateGoal (AC-1, AC-3)', () => {
  it.each([
    ['Active', { status: 'active' as const, progress: 40 }],
    ['Completed', { status: 'completed' as const, progress: 100 }],
  ])(
    'edits an %s Goal and answers it with version + 1 and the Project summary (AC-1)',
    async (_label, goal) => {
      const { useCase } = setup({ goal });

      await expect(useCase.execute(command)).resolves.toEqual({
        ...view(goal),
        name: command.name,
        description: 'Notes',
        priority: 'P1',
        deadline: '2026-07-01',
        version: 5,
        project: { id: PROJECT_ID, name: 'Health', archived: false },
      });
    },
  );

  it('passes id, version, name, its nameKey and null Description and Deadline to the port (AC-1, AC-3)', async () => {
    const { goals, useCase } = setup();

    await useCase.execute({
      ...command,
      description: null,
      deadline: null,
    });

    expect(goals.updates).toHaveLength(1);
    expect(goals.updates[0]!.fields).toEqual({
      id: GOAL_ID,
      version: 4,
      name: command.name,
      nameKey: nameKey(command.name),
      description: null,
      priority: 'P1',
      deadline: null,
    });
  });

  it('runs Workspace lookup, Goal load, Project lock, update and summary in one UnitOfWork, in that order (AC-1, AC-4)', async () => {
    const { log, useCase } = setup();

    await useCase.execute(command);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findById',
      'lockOfChild',
      'update',
      'summaryOf',
      'uow.commit',
    ]);
  });

  it("locks the Goal's own Project for the caller, all in the same transaction (AC-5)", async () => {
    const { lookups, locks, goals, summaries, useCase } = setup({
      owner: 'ws-9',
      workspaceId: 'ws-9',
    });

    await useCase.execute(command);

    expect(locks.map((entry) => entry.ref)).toEqual([
      {
        projectId: PROJECT_ID,
        caller: { userId: 'user-1', workspaceId: 'ws-9' },
      },
    ]);
    const tx = lookups[0]!.tx;
    expect(locks[0]!.tx).toBe(tx);
    expect(goals.finds[0]!.tx).toBe(tx);
    expect(goals.updates[0]!.tx).toBe(tx);
    expect(summaries[0]).toEqual({ projectId: PROJECT_ID, tx });
  });

  it('rethrows GoalNameTakenError from the port and reads no summary (AC-3)', async () => {
    const { goals, summaries, useCase } = setup();
    goals.updateFailure = new GoalNameTakenError();

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      GoalNameTakenError,
    );
    expect(summaries).toEqual([]);
  });
});

describe('UpdateGoal refusal order (AC-4, D-03-25)', () => {
  it.each([
    ['project and Goal archived', true, true, GoalProjectArchivedError],
    ['only the Project archived', true, false, GoalProjectArchivedError],
    ['only the Goal archived', false, true, GoalArchivedError],
  ])(
    '%s: refuses with the right code whatever the version and never writes',
    async (_label, projectArchived, goalArchived, expected) => {
      for (const version of [4, 3]) {
        const { goals, summaries, useCase } = setup({
          projectArchived,
          goal: { archived: goalArchived },
        });

        const error = await outcome(useCase.execute({ ...command, version }));

        expect(error).toBeInstanceOf(expected);
        expect(goals.updates).toEqual([]);
        expect(summaries).toEqual([]);
      }
    },
  );

  it('answers stale_write for an older version when nothing is archived, before the write (AC-4, C1)', async () => {
    const { goals, useCase } = setup();

    const error = await outcome(useCase.execute({ ...command, version: 3 }));

    expect(error).toBeInstanceOf(GoalStaleWriteError);
    expect(goals.updates).toEqual([]);
  });

  it('answers goal_archived when a concurrent Archive hit after the check (update matches no row, re-read is archived) (AC-4)', async () => {
    const { goals, log, useCase } = setup();
    goals.findAnswers = [
      { workspaceId: 'ws-1', goal: view() },
      { workspaceId: 'ws-1', goal: view({ archived: true }) },
    ];
    goals.forcedUpdate = null;

    const error = await outcome(useCase.execute(command));

    expect(error).toBeInstanceOf(GoalArchivedError);
    expect(log.filter((entry) => entry === 'findById')).toHaveLength(2);
  });

  it('answers stale_write when the update matches no row and the Goal is not archived on re-read (AC-4)', async () => {
    const { goals, useCase } = setup();
    goals.findAnswers = [
      { workspaceId: 'ws-1', goal: view() },
      { workspaceId: 'ws-1', goal: view({ version: 5 }) },
    ];
    goals.forcedUpdate = null;

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      GoalStaleWriteError,
    );
  });

  it('answers stale_write when the update matches no row and the Goal is gone on re-read (AC-4)', async () => {
    const { goals, useCase } = setup();
    goals.findAnswers = [{ workspaceId: 'ws-1', goal: view() }, null];
    goals.forcedUpdate = null;

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      GoalStaleWriteError,
    );
  });

  it('applies an edit with the current version once; the same command again is stale_write (AC-7)', async () => {
    const { goals, useCase } = setup();
    await useCase.execute(command);
    goals.findAnswers = [{ workspaceId: 'ws-1', goal: view({ version: 5 }) }];

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      GoalStaleWriteError,
    );
  });

  it('rethrows a Project lock failure unchanged and never writes (AC-4)', async () => {
    const failure = new Error('Project is missing');
    const { goals, useCase } = setup({ lockFailure: failure });

    await expect(useCase.execute(command)).rejects.toBe(failure);
    expect(goals.updates).toEqual([]);
  });
});

describe('UpdateGoal authorization (AC-6)', () => {
  it('rejects with WorkspaceResourceNotFoundError("goal") for an unknown ID before lock and write', async () => {
    const { locks, goals, useCase } = setup({ goal: null });

    const error: unknown = await outcome(useCase.execute(command));

    expect(error).toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect((error as WorkspaceResourceNotFoundError).resourceType).toBe('goal');
    expect(locks).toEqual([]);
    expect(goals.updates).toEqual([]);
  });

  it.each([true, false])(
    'rejects with WorkspaceAccessDeniedError for a Goal of another Workspace (archived %s) before lock and write',
    async (archived) => {
      const { locks, goals, useCase } = setup({
        owner: 'ws-2',
        goal: { archived },
        projectArchived: true,
      });

      await expect(useCase.execute(command)).rejects.toBeInstanceOf(
        WorkspaceAccessDeniedError,
      );
      expect(locks).toEqual([]);
      expect(goals.updates).toEqual([]);
    },
  );

  it('rethrows MembershipMissingError without loading the Goal', async () => {
    const { goals, useCase } = setup({ workspaceId: null });

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      MembershipMissingError,
    );
    expect(goals.finds).toEqual([]);
  });
});

// Clock 2026-01-01T12:00Z, a UTC Workspace: today is 2026-01-01; the stored Goal has the
// Deadline 2026-06-15 and version 4 unless a test says otherwise (D-04-18, C1).
describe('UpdateGoal Deadline before today (AC-3, AC-4, AC-5, AC-6)', () => {
  it.each([
    ['a changed past Deadline', '2026-06-15', '2025-12-31'],
    ['a past Deadline when none is stored', null, '2025-12-31'],
    ['past A to a different past B', '2025-06-01', '2025-07-01'],
    ['a much earlier date', '2026-06-15', '0001-01-01'],
  ])(
    'refuses %s with GoalDeadlineBeforeTodayError, saves nothing and reads no summary (AC-3)',
    async (_label, stored, deadline) => {
      const { goals, summaries, useCase } = setup({
        goal: { deadline: stored },
      });

      const error = await outcome(useCase.execute({ ...command, deadline }));

      expect(error).toBeInstanceOf(GoalDeadlineBeforeTodayError);
      expect(goals.updates).toEqual([]);
      expect(summaries).toEqual([]);
    },
  );

  it.each([['2026-01-01'], ['2026-01-02'], ['9999-12-31']])(
    'saves a changed Deadline %s, today or later, with the other fields (AC-3)',
    async (deadline) => {
      const { goals, useCase } = setup({ goal: { deadline: '2026-06-15' } });

      const result = await useCase.execute({ ...command, deadline });

      expect(result).toMatchObject({
        deadline,
        name: command.name,
        version: 5,
      });
      expect(goals.updates).toHaveLength(1);
    },
  );

  it('saves a past Deadline equal to the stored one with the other changes, and reads no today (AC-5)', async () => {
    const { goals, history, useCase } = setup({
      goal: { deadline: '2025-06-01' },
    });

    const result = await useCase.execute({
      ...command,
      deadline: '2025-06-01',
    });

    expect(result).toMatchObject({
      deadline: '2025-06-01',
      name: command.name,
      priority: 'P1',
      version: 5,
    });
    expect(goals.updates).toHaveLength(1);
    expect(history.listed).toEqual([]);
  });

  it('clears a past stored Deadline with null and reads no today (AC-5)', async () => {
    const { goals, history, useCase } = setup({
      goal: { deadline: '2025-06-01' },
    });

    const result = await useCase.execute({ ...command, deadline: null });

    expect(result).toMatchObject({ deadline: null, version: 5 });
    expect(goals.updates[0]!.fields.deadline).toBeNull();
    expect(history.listed).toEqual([]);
  });

  it('reads today once in the use case transaction for a changed Deadline (AC-3, AC-6)', async () => {
    const { history, lookups, useCase } = setup({
      goal: { deadline: '2026-06-15' },
      owner: 'ws-9',
      workspaceId: 'ws-9',
    });

    await useCase.execute({ ...command, deadline: '2026-07-01' });

    expect(history.listed.map((entry) => entry.workspaceId)).toEqual(['ws-9']);
    expect(history.listed[0]!.tx).toBe(lookups[0]!.tx);
  });

  it.each([
    ['project and Goal archived', true, true, GoalProjectArchivedError],
    ['only the Project archived', true, false, GoalProjectArchivedError],
    ['only the Goal archived', false, true, GoalArchivedError],
  ])(
    '%s: answers the archived refusal, not the Deadline one, for a past Deadline (AC-4)',
    async (_label, projectArchived, goalArchived, expected) => {
      const { goals, history, useCase } = setup({
        projectArchived,
        goal: { archived: goalArchived },
      });

      const error = await outcome(
        useCase.execute({ ...command, deadline: '2025-12-31' }),
      );

      expect(error).toBeInstanceOf(expected);
      expect(goals.updates).toEqual([]);
      expect(history.listed).toEqual([]);
    },
  );

  it('answers stale_write, not the Deadline refusal, for an older version with a past Deadline (AC-4, C1)', async () => {
    const { goals, history, useCase } = setup();

    const error = await outcome(
      useCase.execute({ ...command, version: 3, deadline: '2025-12-31' }),
    );

    expect(error).toBeInstanceOf(GoalStaleWriteError);
    expect(goals.updates).toEqual([]);
    expect(history.listed).toEqual([]);
  });

  it('compares with the Goal at the request version: a newer stored Deadline does not make a past one unchanged (AC-4)', async () => {
    const { goals, useCase } = setup({
      goal: { deadline: '2025-12-30', version: 5 },
    });

    const error = await outcome(
      useCase.execute({ ...command, version: 4, deadline: '2025-12-30' }),
    );

    expect(error).toBeInstanceOf(GoalStaleWriteError);
    expect(goals.updates).toEqual([]);
  });

  it('answers the Deadline refusal before the write, hence before goal_name_taken (AC-4)', async () => {
    const { goals, useCase } = setup();
    goals.updateFailure = new GoalNameTakenError();

    const error = await outcome(
      useCase.execute({ ...command, deadline: '2025-12-31' }),
    );

    expect(error).toBeInstanceOf(GoalDeadlineBeforeTodayError);
    expect(goals.updates).toEqual([]);
  });

  it('fails with a non-domain error for a Workspace without a timezone entry when the Deadline changes (AC-6)', async () => {
    const { goals, useCase } = setup({ entries: [] });

    const error = await outcome(useCase.execute(command));

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(GoalDeadlineBeforeTodayError);
    expect(goals.updates).toEqual([]);
  });

  it('saves for a Workspace without a timezone entry when the Deadline is null or unchanged (AC-6)', async () => {
    const cleared = setup({ entries: [] });
    await expect(
      cleared.useCase.execute({ ...command, deadline: null }),
    ).resolves.toMatchObject({ deadline: null });
    const unchanged = setup({ entries: [], goal: { deadline: '2026-07-01' } });
    await expect(unchanged.useCase.execute(command)).resolves.toMatchObject({
      deadline: '2026-07-01',
    });
  });
});
