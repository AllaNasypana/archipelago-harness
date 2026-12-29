import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import {
  WeekFinalizedError,
  type WeekCalendar,
  type WeekLock,
} from '../../weeks/contracts/index.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import {
  CallerWorkspace,
  MembershipMissingError,
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import {
  GoalArchivedError,
  GoalCompletedError,
  GoalProgressUnchangedError,
  GoalProjectArchivedError,
  GoalStaleWriteError,
} from '../domain/errors.js';
import {
  GoalRepository,
  type GoalView,
  type NewProgressEvent,
} from './goal-repository.js';
import { UpdateGoalProgress } from './update-goal-progress.js';

const GOAL_ID = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const NOW = new Date('2026-01-07T09:30:00.123Z');
// Deliberately not the Monday of NOW: the use case must lock the week `weeksOfInstants` returns.
const WEEK_START = '2025-11-03';

const view = (overrides: Partial<GoalView> = {}): GoalView => ({
  id: GOAL_ID,
  projectId: PROJECT_ID,
  name: 'Run',
  description: null,
  priority: 'P2',
  status: 'active',
  archived: false,
  archivedWithProject: false,
  progress: 40,
  deadline: null,
  version: 4,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  ...overrides,
});

type Found = { workspaceId: string; goal: GoalView } | null;
type Tx = TransactionContext;
type ProgressFields = {
  id: string;
  version: number;
  previousProgress: number;
  progress: number;
};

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

  readonly finds: { id: string; tx: Tx }[] = [];
  readonly sets: { fields: ProgressFields; tx: Tx }[] = [];
  readonly appended: { event: NewProgressEvent; tx: Tx }[] = [];
  found: Found = null;
  /** What `findById` answers from the second call on: the committed state after a lost write. */
  reread: Found | undefined;
  /** `setProgress` answers `null`, as when the version moved after the load. */
  setMatchesNothing = false;

  constructor(private readonly log: CallLog) {
    super();
  }

  findById(id: string, tx: Tx) {
    this.log.push('findById');
    this.finds.push({ id, tx });
    const second = this.finds.length > 1 && this.reread !== undefined;
    return Promise.resolve(second ? this.reread! : this.found);
  }

  setProgress(fields: ProgressFields, tx: Tx): Promise<GoalView | null> {
    this.log.push('setProgress');
    this.sets.push({ fields, tx });
    const stored = this.found?.goal;
    if (this.setMatchesNothing || !stored) return Promise.resolve(null);
    // The lifecycle guard of the real SQL: only an Active, non-archived Goal matches.
    if (stored.archived || stored.status !== 'active') {
      return Promise.resolve(null);
    }
    return Promise.resolve({
      ...stored,
      progress: fields.progress,
      version: stored.version + 1,
    });
  }

  appendProgressEvent(event: NewProgressEvent, tx: Tx): Promise<void> {
    this.log.push('appendProgressEvent');
    this.appended.push({ event, tx });
    return Promise.resolve();
  }

  create() {
    return Promise.reject(new Error('unused'));
  }
  update() {
    return Promise.reject(new Error('unused'));
  }
  archive() {
    return Promise.reject(new Error('unused'));
  }
  restore() {
    return Promise.reject(new Error('unused'));
  }
  complete() {
    return Promise.reject(new Error('unused'));
  }
  reopen() {
    return Promise.reject(new Error('unused'));
  }
  list() {
    return Promise.reject(new Error('unused'));
  }
  countByProject() {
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
  idsOfProject() {
    return Promise.reject(new Error('unused'));
  }
  summariesOf() {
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
}

class LoggingClock extends FakeClock {
  constructor(private readonly log: CallLog) {
    super(NOW);
  }

  now(): Date {
    this.log.push('clock.now');
    return super.now();
  }
}

function setup(
  options: {
    workspaceId?: string | null;
    goal?: Partial<GoalView> | null;
    owner?: string;
    projectArchived?: boolean;
    weekFinalized?: boolean;
  } = {},
) {
  const log: CallLog = [];
  const workspaceId =
    options.workspaceId === undefined ? 'ws-1' : options.workspaceId;
  const lookups: { userId: string; tx: Tx }[] = [];
  const locks: {
    ref: { projectId: string; caller: { userId: string; workspaceId: string } };
    tx: Tx;
  }[] = [];
  const summaries: { projectId: string; tx: Tx }[] = [];
  const weekReads: { workspaceId: string; instants: Date[]; tx: Tx }[] = [];
  const opened: { workspaceId: string; weekStarts: string[]; tx: Tx }[] = [];
  const workspaces = {
    findWorkspaceIdOf: (userId: string, tx: Tx) => {
      log.push('findWorkspaceIdOf');
      lookups.push({ userId, tx });
      return Promise.resolve(workspaceId);
    },
  } as unknown as WorkspaceRepository;
  const projectReferences = {
    lockOfChild: (ref: (typeof locks)[number]['ref'], tx: Tx) => {
      log.push('lockOfChild');
      locks.push({ ref, tx });
      return Promise.resolve({ archived: options.projectArchived ?? false });
    },
    summaryOf: (ref: { projectId: string }, tx: Tx) => {
      log.push('summaryOf');
      summaries.push({ projectId: ref.projectId, tx });
      return Promise.resolve({
        id: ref.projectId,
        name: 'Health',
        archived: false,
      });
    },
  } as unknown as ProjectReferences;
  const weekCalendar = {
    weeksOfInstants: (wsId: string, instants: Date[], tx: Tx) => {
      log.push('weeksOfInstants');
      weekReads.push({ workspaceId: wsId, instants, tx });
      return Promise.resolve([{ weekStart: WEEK_START, timeZone: 'UTC' }]);
    },
  } as unknown as WeekCalendar;
  const weekLock = {
    assertOpen: (wsId: string, weekStarts: string[], tx: Tx) => {
      log.push('assertOpen');
      opened.push({ workspaceId: wsId, weekStarts, tx });
      return options.weekFinalized
        ? Promise.reject(new WeekFinalizedError(weekStarts[0]!))
        : Promise.resolve();
    },
  } as unknown as WeekLock;
  const goals = new FakeGoalRepository(log);
  goals.found =
    options.goal === null
      ? null
      : {
          workspaceId: options.owner ?? 'ws-1',
          goal: view(options.goal ?? {}),
        };
  const useCase = new UpdateGoalProgress(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    goals,
    projectReferences,
    weekCalendar,
    weekLock,
    new LoggingClock(log),
  );
  return {
    log,
    lookups,
    locks,
    summaries,
    weekReads,
    opened,
    goals,
    useCase,
  };
}

const command = {
  userId: 'user-1',
  goalId: GOAL_ID,
  progress: 60,
  note: null as string | null,
  version: 4,
};

const outcome = (promise: Promise<unknown>) =>
  promise.then(
    () => 'ok' as const,
    (error: unknown) => error,
  );

const THE_CHECKS = [
  'clock.now',
  'weeksOfInstants',
  'assertOpen',
  'lockOfChild',
];
const NOTHING_AFTER_THE_LOCKS = [
  'setProgress',
  'appendProgressEvent',
  'summaryOf',
];
/** The four checks ran, each once and in this order, whatever else the log holds. */
const ranInOrder = (log: CallLog, steps: string[]) =>
  JSON.stringify(log.filter((entry) => steps.includes(entry))) ===
  JSON.stringify(steps);

const NOTHING_AFTER_THE_CHECKS = [
  'clock.now',
  'weeksOfInstants',
  'assertOpen',
  'lockOfChild',
  'setProgress',
  'appendProgressEvent',
  'summaryOf',
];

describe('UpdateGoalProgress (AC-1, AC-7)', () => {
  it('answers the Goal with the new progress, version + 1 and the Project summary (AC-1)', async () => {
    const { useCase } = setup();

    await expect(useCase.execute(command)).resolves.toEqual({
      ...view(),
      progress: 60,
      version: 5,
      project: { id: PROJECT_ID, name: 'Health', archived: false },
    });
  });

  it.each([
    ['an increase', 40, 60],
    ['a decrease', 60, 40],
    ['reaching 100', 99, 100],
    ['leaving 100', 100, 30],
  ])(
    'passes the guard fields and the Event to the ports for %s (AC-1)',
    async (_label, stored, progress) => {
      const { goals, useCase } = setup({
        owner: 'ws-9',
        workspaceId: 'ws-9',
        goal: { progress: stored },
      });

      await useCase.execute({ ...command, progress, note: 'Felt good' });

      expect(goals.sets.map((call) => call.fields)).toEqual([
        { id: GOAL_ID, version: 4, previousProgress: stored, progress },
      ]);
      expect(goals.appended.map((call) => call.event)).toEqual([
        {
          workspaceId: 'ws-9',
          goalId: GOAL_ID,
          previousProgress: stored,
          newProgress: progress,
          note: 'Felt good',
          occurredAt: NOW,
        },
      ]);
    },
  );

  it('passes a null Note through as null (AC-1)', async () => {
    const { goals, useCase } = setup();

    await useCase.execute(command);

    expect(goals.appended[0]!.event.note).toBeNull();
  });

  it('keeps the status: a Goal that reaches 100 is written only through setProgress (AC-1, BR-010)', async () => {
    const { useCase } = setup({ goal: { progress: 99 } });

    const result = await useCase.execute({ ...command, progress: 100 });

    expect(result).toMatchObject({
      progress: 100,
      status: 'active',
      archived: false,
    });
  });

  it('runs every step in one UnitOfWork in the lock order: week, Project, Goal, Event (AC-7)', async () => {
    const { log, useCase } = setup();

    await useCase.execute(command);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findById',
      'clock.now',
      'weeksOfInstants',
      'assertOpen',
      'lockOfChild',
      'setProgress',
      'appendProgressEvent',
      'summaryOf',
      'uow.commit',
    ]);
  });

  it('reads the clock once; that instant picks the week and stamps the Event (AC-1, AC-7)', async () => {
    const { log, weekReads, goals, useCase } = setup();

    await useCase.execute(command);

    expect(log.filter((entry) => entry === 'clock.now')).toHaveLength(1);
    expect(weekReads.map((read) => read.instants)).toEqual([[NOW]]);
    expect(goals.appended[0]!.event.occurredAt).toEqual(NOW);
  });

  it('locks the week that weeksOfInstants returned, not one it computed, in the Workspace of the caller (AC-7)', async () => {
    const { opened, weekReads, useCase } = setup({
      owner: 'ws-9',
      workspaceId: 'ws-9',
    });

    await useCase.execute(command);

    expect(weekReads.map((read) => read.workspaceId)).toEqual(['ws-9']);
    expect(
      opened.map(({ workspaceId, weekStarts }) => ({
        workspaceId,
        weekStarts,
      })),
    ).toEqual([{ workspaceId: 'ws-9', weekStarts: [WEEK_START] }]);
  });

  it("locks the Goal's own Project for the caller, all in the same transaction (AC-7)", async () => {
    const { lookups, locks, goals, summaries, weekReads, opened, useCase } =
      setup({ owner: 'ws-9', workspaceId: 'ws-9' });

    await useCase.execute(command);

    expect(locks.map((entry) => entry.ref)).toEqual([
      {
        projectId: PROJECT_ID,
        caller: { userId: 'user-1', workspaceId: 'ws-9' },
      },
    ]);
    const tx = lookups[0]!.tx;
    expect(goals.finds[0]!.tx).toBe(tx);
    expect(weekReads[0]!.tx).toBe(tx);
    expect(opened[0]!.tx).toBe(tx);
    expect(locks[0]!.tx).toBe(tx);
    expect(goals.sets[0]!.tx).toBe(tx);
    expect(goals.appended[0]!.tx).toBe(tx);
    expect(summaries[0]).toEqual({ projectId: PROJECT_ID, tx });
  });
});

describe('UpdateGoalProgress refusals (AC-3, AC-4)', () => {
  it.each([
    ['a lower stored version', { version: 5 }, { version: 4 }],
    ['a higher stored version', { version: 4 }, { version: 7 }],
  ])(
    'answers GoalStaleWriteError for %s after the week and Project locks and writes nothing (AC-4, AC-6)',
    async (_label, stored, sent) => {
      const { log, useCase } = setup({ goal: stored });

      const error = await outcome(useCase.execute({ ...command, ...sent }));

      expect(error).toBeInstanceOf(GoalStaleWriteError);
      expect(ranInOrder(log, THE_CHECKS)).toBe(true);
      for (const step of NOTHING_AFTER_THE_LOCKS) {
        expect(log).not.toContain(step);
      }
    },
  );

  it('answers GoalProgressUnchangedError for the stored value with the current version after the week and Project locks and writes nothing (AC-3, AC-6)', async () => {
    const { log, useCase } = setup({ goal: { progress: 60 } });

    const error = await outcome(useCase.execute(command));

    expect(error).toBeInstanceOf(GoalProgressUnchangedError);
    expect(ranInOrder(log, THE_CHECKS)).toBe(true);
    for (const step of NOTHING_AFTER_THE_LOCKS) {
      expect(log).not.toContain(step);
    }
  });

  it('answers stale_write, not unchanged, for a stale version with the stored value: a repeat of a save is always stale (AC-3, AC-4)', async () => {
    const { log, useCase } = setup({ goal: { progress: 60, version: 5 } });

    const error = await outcome(useCase.execute(command));

    expect(error).toBeInstanceOf(GoalStaleWriteError);
    expect(error).not.toBeInstanceOf(GoalProgressUnchangedError);
    expect(log).not.toContain('setProgress');
  });

  it('answers GoalStaleWriteError and appends no Event when setProgress matches no row (AC-4)', async () => {
    const { goals, summaries, log, useCase } = setup();
    goals.setMatchesNothing = true;

    const error = await outcome(useCase.execute(command));

    expect(error).toBeInstanceOf(GoalStaleWriteError);
    expect(goals.appended).toEqual([]);
    expect(summaries).toEqual([]);
    expect(log).not.toContain('uow.commit');
  });

  it('rethrows an Event failure unchanged and reads no summary (AC-6)', async () => {
    const failure = new Error('insert failed');
    const { goals, summaries, useCase } = setup();
    goals.appendProgressEvent = () => Promise.reject(failure);

    await expect(useCase.execute(command)).rejects.toBe(failure);
    expect(summaries).toEqual([]);
  });
});

describe('UpdateGoalProgress authorization (AC-5)', () => {
  it('rejects with WorkspaceResourceNotFoundError("goal") for an unknown ID before any clock, week, lock or write', async () => {
    const { log, useCase } = setup({ goal: null });

    const error: unknown = await outcome(useCase.execute(command));

    expect(error).toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect((error as WorkspaceResourceNotFoundError).resourceType).toBe('goal');
    for (const step of NOTHING_AFTER_THE_CHECKS) {
      expect(log).not.toContain(step);
    }
  });

  it.each([
    ['a stale version', { version: 9 }],
    ['the stored value', { progress: 60 }],
    ['an archived Goal', { archived: true }],
  ])(
    'rejects with WorkspaceAccessDeniedError for a Goal of another Workspace with %s, before any clock, week, lock or write',
    async (_label, goal) => {
      const { log, useCase } = setup({ owner: 'ws-2', goal });

      await expect(useCase.execute(command)).rejects.toBeInstanceOf(
        WorkspaceAccessDeniedError,
      );
      for (const step of NOTHING_AFTER_THE_CHECKS) {
        expect(log).not.toContain(step);
      }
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

describe('UpdateGoalProgress locked states (AC-1, AC-2, AC-3, AC-4)', () => {
  const refusals: [string, Parameters<typeof setup>[0], new () => unknown][] = [
    ['a Completed Goal', { goal: { status: 'completed' } }, GoalCompletedError],
    ['an Archived Goal', { goal: { archived: true } }, GoalArchivedError],
    [
      'a Goal of an archived Project',
      { projectArchived: true },
      GoalProjectArchivedError,
    ],
  ];

  it.each(refusals)(
    'refuses %s with its own error after the week and Project locks, any version, any value (AC-1, AC-2)',
    async (_label, options, expected) => {
      for (const sent of [
        { version: 4, progress: 60 },
        { version: 9, progress: 60 },
        { version: 4, progress: 40 },
      ]) {
        const { log, useCase } = setup(options);

        const error = await outcome(useCase.execute({ ...command, ...sent }));

        expect(error).toBeInstanceOf(expected);
        expect(ranInOrder(log, THE_CHECKS)).toBe(true);
        for (const step of NOTHING_AFTER_THE_LOCKS) {
          expect(log).not.toContain(step);
        }
        expect(log).not.toContain('uow.commit');
      }
    },
  );

  it('refuses a finalized week with WeekFinalizedError before the Project lock, whatever the Goal state (AC-3, AC-4)', async () => {
    const { log, useCase } = setup({
      weekFinalized: true,
      projectArchived: true,
      goal: { archived: true, status: 'completed', version: 9 },
    });

    const error = await outcome(useCase.execute(command));

    expect(error).toBeInstanceOf(WeekFinalizedError);
    expect(log).toContain('assertOpen');
    for (const step of ['lockOfChild', ...NOTHING_AFTER_THE_LOCKS]) {
      expect(log).not.toContain(step);
    }
  });

  it.each([
    [
      'a finalized week, an archived Project and a stale version',
      { weekFinalized: true, projectArchived: true, goal: { version: 7 } },
      WeekFinalizedError,
    ],
    [
      'an archived Project and an archived Goal',
      { projectArchived: true, goal: { archived: true } },
      GoalProjectArchivedError,
    ],
    [
      'an Archived and Completed Goal',
      { goal: { archived: true, status: 'completed' as const } },
      GoalArchivedError,
    ],
    [
      'a Completed Goal and a stale version',
      { goal: { status: 'completed' as const, version: 7 } },
      GoalCompletedError,
    ],
    [
      'a Completed Goal and the stored value',
      { goal: { status: 'completed' as const, progress: 60 } },
      GoalCompletedError,
    ],
  ])(
    'answers one code in the order of C1 for %s (AC-4)',
    async (_label, options, expected) => {
      const { goals, useCase } = setup(options);

      const error = await outcome(useCase.execute(command));

      expect(error).toBeInstanceOf(expected);
      expect(goals.sets).toEqual([]);
      expect(goals.appended).toEqual([]);
    },
  );

  it('answers a Completed Goal at the stored value with GoalCompletedError, not unchanged (AC-1, AC-4)', async () => {
    const { useCase } = setup({
      goal: { status: 'completed', progress: 100 },
    });

    const error = await outcome(useCase.execute({ ...command, progress: 100 }));

    expect(error).toBeInstanceOf(GoalCompletedError);
  });
});

describe('UpdateGoalProgress after a lost guarded write (AC-2, AC-5)', () => {
  it.each([
    ['archived', { archived: true }, GoalArchivedError],
    ['completed', { status: 'completed' as const }, GoalCompletedError],
    [
      'archived and completed',
      { archived: true, status: 'completed' as const },
      GoalArchivedError,
    ],
    ['neither', {}, GoalStaleWriteError],
  ])(
    're-reads the Goal in the same transaction and answers its state when setProgress matches nothing: %s (AC-5)',
    async (_label, committed, expected) => {
      const { goals, summaries, log, useCase } = setup();
      goals.setMatchesNothing = true;
      goals.reread = { workspaceId: 'ws-1', goal: view(committed) };

      const error = await outcome(useCase.execute(command));

      expect(error).toBeInstanceOf(expected);
      expect(goals.finds).toHaveLength(2);
      expect(goals.finds[1]!.tx).toBe(goals.finds[0]!.tx);
      expect(log.indexOf('setProgress')).toBeLessThan(
        log.lastIndexOf('findById'),
      );
      expect(goals.appended).toEqual([]);
      expect(summaries).toEqual([]);
      expect(log).not.toContain('uow.commit');
    },
  );
});
