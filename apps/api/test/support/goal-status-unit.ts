import type { Clock } from '../../src/common/clock.js';
import type {
  TransactionContext,
  UnitOfWork,
} from '../../src/common/unit-of-work.js';
import {
  GoalRepository,
  type GoalDetailsView,
  type GoalView,
  type ProjectGoalCount,
} from '../../src/modules/goals/application/goal-repository.js';
import {
  GoalArchivedError,
  GoalProjectArchivedError,
} from '../../src/modules/goals/domain/errors.js';
import type { ProjectReferences } from '../../src/modules/projects/contracts/index.js';
import type { WorkspaceRepository } from '../../src/modules/workspaces/application/workspace-repository.js';
import {
  CallerWorkspace,
  MembershipMissingError,
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../src/modules/workspaces/contracts/index.js';
import { FakeClock } from './fake-clock.js';
import { GOAL_ID, PROJECT_ID } from './goal-transition-unit.js';
import { PassThroughUnitOfWork, type CallLog } from './identity-fakes.js';

const NOW = new Date('2026-03-04T05:06:07.000Z');

export type StatusKind = 'complete' | 'reopen';
type Found = { workspaceId: string; goal: GoalView } | null;
type Write = { id: string; at: Date; tx: TransactionContext };

interface StatusUseCase {
  execute(command: {
    userId: string;
    goalId: string;
  }): Promise<GoalDetailsView>;
}
type UseCaseClass = new (
  unitOfWork: UnitOfWork,
  callerWorkspace: CallerWorkspace,
  goals: GoalRepository,
  projectReferences: ProjectReferences,
  clock: Clock,
) => StatusUseCase;

export const goalView = (overrides: Partial<GoalView> = {}): GoalView => ({
  id: GOAL_ID,
  projectId: PROJECT_ID,
  name: 'Run',
  description: 'Old',
  priority: 'P2',
  status: 'active',
  archived: false,
  archivedWithProject: false,
  progress: 100,
  deadline: '2026-06-15',
  version: 4,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  ...overrides,
});

/** The port as the guarded UPDATE behaves: a row only from the start state. */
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

  readonly finds: { id: string; tx: TransactionContext }[] = [];
  readonly writes: Write[] = [];
  /** Answers of consecutive `findById` calls; the last one repeats. */
  findAnswers: Found[] = [];
  /** When set, the write answers it (a concurrent change won: `null`). */
  forcedWrite: GoalView | null | undefined = undefined;

  constructor(
    private readonly log: CallLog,
    private readonly kind: StatusKind,
  ) {
    super();
  }

  create(): Promise<GoalView> {
    return Promise.reject(new Error('unused'));
  }

  update(): Promise<GoalView | null> {
    return Promise.reject(new Error('unused'));
  }

  list(): Promise<GoalView[]> {
    return Promise.reject(new Error('unused'));
  }

  archive(): Promise<GoalView | null> {
    return Promise.reject(new Error('unused'));
  }

  restore(): Promise<GoalView | null> {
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

  complete(id: string, at: Date, tx: TransactionContext) {
    return this.write('complete', id, at, tx);
  }

  reopen(id: string, at: Date, tx: TransactionContext) {
    return this.write('reopen', id, at, tx);
  }

  private write(
    kind: StatusKind,
    id: string,
    at: Date,
    tx: TransactionContext,
  ) {
    this.log.push(kind);
    this.writes.push({ id, at, tx });
    if (kind !== this.kind) return Promise.reject(new Error('wrong write'));
    if (this.forcedWrite !== undefined)
      return Promise.resolve(this.forcedWrite);
    const stored = this.findAnswers[0]?.goal;
    if (!stored) return Promise.resolve(null);
    return Promise.resolve({
      ...stored,
      status:
        kind === 'complete' ? ('completed' as const) : ('active' as const),
      version: stored.version + 1,
    });
  }
}

export interface StatusOptions {
  goal?: Partial<GoalView> | null;
  owner?: string;
  workspaceId?: string | null;
  projectArchived?: boolean;
}

export function setupStatus(
  kind: StatusKind,
  UseCase: UseCaseClass,
  options: StatusOptions,
) {
  const log: CallLog = [];
  const workspaceId =
    options.workspaceId === undefined ? 'ws-1' : options.workspaceId;
  const locks: {
    ref: { projectId: string; caller: { userId: string; workspaceId: string } };
    tx: TransactionContext;
  }[] = [];
  const summaries: { projectId: string; tx: TransactionContext }[] = [];
  const lookups: { tx: TransactionContext }[] = [];
  const workspaces = {
    findWorkspaceIdOf: (_userId: string, tx: TransactionContext) => {
      log.push('findWorkspaceIdOf');
      lookups.push({ tx });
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
      return Promise.resolve({ archived: options.projectArchived ?? false });
    },
    summaryOf: (ref: { projectId: string }, tx: TransactionContext) => {
      log.push('summaryOf');
      summaries.push({ projectId: ref.projectId, tx });
      return Promise.resolve({
        id: ref.projectId,
        name: 'Health',
        archived: options.projectArchived ?? false,
      });
    },
  } as unknown as ProjectReferences;
  const goals = new FakeGoalRepository(log, kind);
  goals.findAnswers =
    options.goal === null
      ? [null]
      : [
          {
            workspaceId: options.owner ?? 'ws-1',
            goal: goalView(options.goal ?? {}),
          },
        ];
  const useCase = new UseCase(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    goals,
    projectReferences,
    new FakeClock(NOW),
  );
  return { log, locks, summaries, lookups, goals, useCase };
}

export const statusCommand = { userId: 'user-1', goalId: GOAL_ID };

export const outcome = (promise: Promise<unknown>) =>
  promise.then(
    () => 'ok' as const,
    (error: unknown) => error,
  );

/**
 * The cases `CompleteGoal` and `ReopenGoal` share, mirrored by `kind`: Complete starts from an
 * Active Goal at 100, Reopen from a Completed one; the archive flag is independent.
 */
export function describeGoalStatus(
  kind: StatusKind,
  UseCase: UseCaseClass,
): void {
  const startStatus = kind === 'complete' ? 'active' : 'completed';
  const targetStatus = kind === 'complete' ? 'completed' : 'active';
  const acChange = kind === 'complete' ? 'AC-1' : 'AC-3';
  const acRefuse = kind === 'complete' ? 'AC-2' : 'AC-4';
  const call = (options: StatusOptions = {}) =>
    setupStatus(kind, UseCase, {
      ...options,
      goal:
        options.goal === null ? null : { status: startStatus, ...options.goal },
    });
  const project = (archived = false) => ({
    id: PROJECT_ID,
    name: 'Health',
    archived,
  });

  it.each(kind === 'complete' ? [100] : [100, 60])(
    `${kind}s a non-archived Goal at progress %i once with the Clock instant, keeps progress, answers version + 1 and the Project summary (${acChange})`,
    async (progress) => {
      const { goals, useCase } = call({ goal: { progress } });

      await expect(useCase.execute(statusCommand)).resolves.toEqual({
        ...goalView({ status: targetStatus, progress }),
        version: 5,
        project: project(),
      });
      expect(goals.writes).toHaveLength(1);
      expect(goals.writes[0]).toMatchObject({ id: GOAL_ID, at: NOW });
    },
  );

  it(`runs Workspace lookup, Goal load, Project lock, ${kind} and summary in one UnitOfWork, in that order (${acChange})`, async () => {
    const { log, useCase } = call();

    await useCase.execute(statusCommand);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findById',
      'lockOfChild',
      kind,
      'summaryOf',
      'uow.commit',
    ]);
  });

  it(`locks the Goal's own Project for the caller in the same transaction as load, ${kind} and summary (${acChange}, D-03-14)`, async () => {
    const { lookups, locks, goals, summaries, useCase } = call({
      owner: 'ws-9',
      workspaceId: 'ws-9',
    });

    await useCase.execute(statusCommand);

    expect(locks.map((entry) => entry.ref)).toEqual([
      {
        projectId: PROJECT_ID,
        caller: { userId: 'user-1', workspaceId: 'ws-9' },
      },
    ]);
    const tx = lookups[0]!.tx;
    expect(locks[0]!.tx).toBe(tx);
    expect(goals.finds[0]!.tx).toBe(tx);
    expect(goals.writes[0]!.tx).toBe(tx);
    expect(summaries[0]).toEqual({ projectId: PROJECT_ID, tx });
  });

  it(`refuses a real change under an archived Project with GoalProjectArchivedError and writes nothing (${acRefuse})`, async () => {
    const { goals, summaries, useCase } = call({ projectArchived: true });

    const error = await outcome(useCase.execute(statusCommand));

    expect(error).toBeInstanceOf(GoalProjectArchivedError);
    expect(goals.writes).toEqual([]);
    expect(summaries).toEqual([]);
  });

  it(`refuses an archived Goal that would change with GoalArchivedError and writes nothing (${acRefuse})`, async () => {
    const { goals, summaries, useCase } = call({ goal: { archived: true } });

    const error = await outcome(useCase.execute(statusCommand));

    expect(error).toBeInstanceOf(GoalArchivedError);
    expect(goals.writes).toEqual([]);
    expect(summaries).toEqual([]);
  });

  it(`reports the archived Project before the archived Goal (${acRefuse}, D-03-25)`, async () => {
    const { goals, useCase } = call({
      goal: { archived: true },
      projectArchived: true,
    });

    expect(await outcome(useCase.execute(statusCommand))).toBeInstanceOf(
      GoalProjectArchivedError,
    );
    expect(goals.writes).toEqual([]);
  });

  it.each([
    [false, false],
    [true, false],
    [false, true],
    [true, true],
  ])(
    `repeat on a Goal already ${targetStatus} (Project archived: %s, Goal archived: %s): answers it with the Project summary, takes no lock and writes nothing (AC-5)`,
    async (projectArchived, goalArchived) => {
      const { log, goals, locks, useCase } = call({
        goal: { status: targetStatus, archived: goalArchived, version: 7 },
        projectArchived,
      });

      await expect(useCase.execute(statusCommand)).resolves.toEqual({
        ...goalView({
          status: targetStatus,
          archived: goalArchived,
          version: 7,
        }),
        project: project(projectArchived),
      });
      expect(locks).toEqual([]);
      expect(goals.writes).toEqual([]);
      expect(log).toEqual([
        'uow.begin',
        'findWorkspaceIdOf',
        'findById',
        'summaryOf',
        'uow.commit',
      ]);
    },
  );

  it('answers the re-read Goal when a concurrent change won (write matches no row): one write, no retry, no error (AC-6)', async () => {
    const { goals, log, useCase } = call();
    const winner = goalView({ status: targetStatus, version: 5 });
    goals.findAnswers = [
      { workspaceId: 'ws-1', goal: goalView({ status: startStatus }) },
      { workspaceId: 'ws-1', goal: winner },
    ];
    goals.forcedWrite = null;

    await expect(useCase.execute(statusCommand)).resolves.toEqual({
      ...winner,
      project: project(),
    });
    expect(goals.writes).toHaveLength(1);
    expect(log.filter((entry) => entry === 'findById')).toHaveLength(2);
    expect(log.at(-2)).toBe('summaryOf');
  });

  it('answers the re-read Goal still at the start state with no check failing: one write, no retry (AC-6, F1)', async () => {
    const { goals, useCase } = call();
    const unchanged = goalView({ status: startStatus, version: 4 });
    goals.findAnswers = [
      { workspaceId: 'ws-1', goal: unchanged },
      { workspaceId: 'ws-1', goal: unchanged },
    ];
    goals.forcedWrite = null;

    await expect(useCase.execute(statusCommand)).resolves.toEqual({
      ...unchanged,
      project: project(),
    });
    expect(goals.writes).toHaveLength(1);
  });

  it('throws GoalArchivedError when the re-read Goal was archived by the concurrent change (AC-6)', async () => {
    const { goals, useCase } = call();
    goals.findAnswers = [
      { workspaceId: 'ws-1', goal: goalView({ status: startStatus }) },
      {
        workspaceId: 'ws-1',
        goal: goalView({ status: startStatus, archived: true, version: 5 }),
      },
    ];
    goals.forcedWrite = null;

    expect(await outcome(useCase.execute(statusCommand))).toBeInstanceOf(
      GoalArchivedError,
    );
    expect(goals.writes).toHaveLength(1);
  });

  it('rejects with WorkspaceResourceNotFoundError("goal") for an unknown ID before lock and write (AC-7)', async () => {
    const { locks, goals, useCase } = call({ goal: null });

    const error: unknown = await outcome(useCase.execute(statusCommand));

    expect(error).toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect((error as WorkspaceResourceNotFoundError).resourceType).toBe('goal');
    expect(locks).toEqual([]);
    expect(goals.writes).toEqual([]);
  });

  it.each([
    ['start state', startStatus],
    ['target state', targetStatus],
  ] as const)(
    'rejects with WorkspaceAccessDeniedError for a Goal of another Workspace (%s, Project archived) before lock, summary and write (AC-7)',
    async (_label, status) => {
      const { locks, summaries, goals, useCase } = call({
        owner: 'ws-2',
        goal: { status },
        projectArchived: true,
      });

      await expect(useCase.execute(statusCommand)).rejects.toBeInstanceOf(
        WorkspaceAccessDeniedError,
      );
      expect(locks).toEqual([]);
      expect(summaries).toEqual([]);
      expect(goals.writes).toEqual([]);
    },
  );

  it('rethrows MembershipMissingError without loading the Goal (AC-7)', async () => {
    const { goals, useCase } = call({ workspaceId: null });

    await expect(useCase.execute(statusCommand)).rejects.toBeInstanceOf(
      MembershipMissingError,
    );
    expect(goals.finds).toEqual([]);
  });
}
