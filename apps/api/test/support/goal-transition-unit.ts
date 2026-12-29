import type { Clock } from '../../src/common/clock.js';
import type { UnitOfWork } from '../../src/common/unit-of-work.js';
import type { TransactionContext } from '../../src/common/unit-of-work.js';
import {
  GoalRepository,
  type GoalDetailsView,
  type GoalView,
  type ProjectGoalCount,
} from '../../src/modules/goals/application/goal-repository.js';
import { GoalProjectArchivedError } from '../../src/modules/goals/domain/errors.js';
import type { WorkspaceRepository } from '../../src/modules/workspaces/application/workspace-repository.js';
import type { ProjectReferences } from '../../src/modules/projects/contracts/index.js';
import {
  CallerWorkspace,
  MembershipMissingError,
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../src/modules/workspaces/contracts/index.js';
import { FakeClock } from './fake-clock.js';
import { PassThroughUnitOfWork, type CallLog } from './identity-fakes.js';

export const GOAL_ID = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
export const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const NOW = new Date('2026-03-04T05:06:07.000Z');

type Kind = 'archive' | 'restore';
type Found = { workspaceId: string; goal: GoalView } | null;
type Transition = { id: string; at: Date; tx: TransactionContext };

interface TransitionUseCase {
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
) => TransitionUseCase;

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

/** The port as the guarded UPDATE behaves: a row only when the Goal is not yet at the target. */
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
  readonly writes: Transition[] = [];
  /** Answers of consecutive `findById` calls; the last one repeats. */
  findAnswers: Found[] = [];
  /** When set, the write answers it (a concurrent transition won: `null`). */
  forcedWrite: GoalView | null | undefined = undefined;

  constructor(
    private readonly log: CallLog,
    private readonly kind: Kind,
  ) {
    super();
  }

  create(): Promise<GoalView> {
    return Promise.reject(new Error('unused'));
  }

  complete(): Promise<GoalView | null> {
    return Promise.reject(new Error('unused'));
  }

  reopen(): Promise<GoalView | null> {
    return Promise.reject(new Error('unused'));
  }

  update(): Promise<GoalView | null> {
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

  archive(id: string, at: Date, tx: TransactionContext) {
    return this.write('archive', id, at, tx);
  }

  restore(id: string, at: Date, tx: TransactionContext) {
    return this.write('restore', id, at, tx);
  }

  private write(kind: Kind, id: string, at: Date, tx: TransactionContext) {
    this.log.push(kind);
    this.writes.push({ id, at, tx });
    if (kind !== this.kind) return Promise.reject(new Error('wrong write'));
    if (this.forcedWrite !== undefined)
      return Promise.resolve(this.forcedWrite);
    const stored = this.findAnswers[0]?.goal;
    if (!stored) return Promise.resolve(null);
    return Promise.resolve({
      ...stored,
      archived: kind === 'archive',
      version: stored.version + 1,
    });
  }
}

function setup(
  kind: Kind,
  UseCase: UseCaseClass,
  options: {
    goal?: Partial<GoalView> | null;
    owner?: string;
    workspaceId?: string | null;
    projectArchived?: boolean;
  },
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
            goal: view(options.goal ?? {}),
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

const command = { userId: 'user-1', goalId: GOAL_ID };

const outcome = (promise: Promise<unknown>) =>
  promise.then(
    () => 'ok' as const,
    (error: unknown) => error,
  );

/**
 * The cases `ArchiveGoal` and `RestoreGoal` share, mirrored by `kind`: `target` is the archive
 * flag after the transition, `from` the flag before it.
 */
export function describeGoalTransition(
  kind: Kind,
  UseCase: UseCaseClass,
): void {
  const target = kind === 'archive';
  const from = !target;
  const ac = target ? 'AC-1' : 'AC-2';
  const call = (options: Parameters<typeof setup>[2] = {}) =>
    setup(kind, UseCase, {
      ...options,
      goal: options.goal === null ? null : { archived: from, ...options.goal },
    });
  const project = (archived = false) => ({
    id: PROJECT_ID,
    name: 'Health',
    archived,
  });

  it.each([
    ['Active', { status: 'active' as const, progress: 40 }],
    ['Completed', { status: 'completed' as const, progress: 100 }],
  ])(
    `${kind}s an %s Goal once with the Clock instant, keeps status and progress, answers version + 1 and the Project summary (${ac})`,
    async (_label, goal) => {
      const { goals, useCase } = call({ goal });

      await expect(useCase.execute(command)).resolves.toEqual({
        ...view({ ...goal, archived: target }),
        version: 5,
        project: project(),
      });
      expect(goals.writes).toHaveLength(1);
      expect(goals.writes[0]).toMatchObject({ id: GOAL_ID, at: NOW });
    },
  );

  it(`runs Workspace lookup, Goal load, Project lock, ${kind} and summary in one UnitOfWork, in that order (${ac})`, async () => {
    const { log, useCase } = call();

    await useCase.execute(command);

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

  it(`locks the Goal's own Project for the caller in the same transaction as load, ${kind} and summary (${ac}, D-03-14)`, async () => {
    const { lookups, locks, goals, summaries, useCase } = call({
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
    expect(goals.writes[0]!.tx).toBe(tx);
    expect(summaries[0]).toEqual({ projectId: PROJECT_ID, tx });
  });

  it('refuses a real change under an archived Project with GoalProjectArchivedError and writes nothing (AC-3)', async () => {
    const { goals, summaries, useCase } = call({ projectArchived: true });

    const error = await outcome(useCase.execute(command));

    expect(error).toBeInstanceOf(GoalProjectArchivedError);
    expect(goals.writes).toEqual([]);
    expect(summaries).toEqual([]);
  });

  it.each([
    ['Active', false],
    ['archived', true],
  ])(
    `repeat on a Goal already ${target ? 'archived' : 'restored'} under an %s Project: answers it with the Project summary, takes no lock and writes nothing (AC-4)`,
    async (_label, projectArchived) => {
      const { log, goals, locks, useCase } = call({
        goal: { archived: target, version: 7 },
        projectArchived,
      });

      await expect(useCase.execute(command)).resolves.toEqual({
        ...view({ archived: target, version: 7 }),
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

  it('answers the re-read Goal when a concurrent transition won (write matches no row): one write, no retry, no error (AC-4)', async () => {
    const { goals, log, useCase } = call();
    const winner = view({ archived: target, version: 5 });
    goals.findAnswers = [
      { workspaceId: 'ws-1', goal: view({ archived: from }) },
      { workspaceId: 'ws-1', goal: winner },
    ];
    goals.forcedWrite = null;

    await expect(useCase.execute(command)).resolves.toEqual({
      ...winner,
      project: project(),
    });
    expect(goals.writes).toHaveLength(1);
    expect(log.filter((entry) => entry === 'findById')).toHaveLength(2);
    expect(log.at(-2)).toBe('summaryOf');
  });

  it('rejects with WorkspaceResourceNotFoundError("goal") for an unknown ID before lock and write (AC-5)', async () => {
    const { locks, goals, useCase } = call({ goal: null });

    const error: unknown = await outcome(useCase.execute(command));

    expect(error).toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect((error as WorkspaceResourceNotFoundError).resourceType).toBe('goal');
    expect(locks).toEqual([]);
    expect(goals.writes).toEqual([]);
  });

  it.each([
    ['from-state', from],
    ['target-state', target],
  ])(
    'rejects with WorkspaceAccessDeniedError for a Goal of another Workspace (%s) before lock, summary and write (AC-5)',
    async (_label, archived) => {
      const { locks, summaries, goals, useCase } = call({
        owner: 'ws-2',
        goal: { archived },
        projectArchived: true,
      });

      await expect(useCase.execute(command)).rejects.toBeInstanceOf(
        WorkspaceAccessDeniedError,
      );
      expect(locks).toEqual([]);
      expect(summaries).toEqual([]);
      expect(goals.writes).toEqual([]);
    },
  );

  it('rethrows MembershipMissingError without loading the Goal (AC-5)', async () => {
    const { goals, useCase } = call({ workspaceId: null });

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      MembershipMissingError,
    );
    expect(goals.finds).toEqual([]);
  });
}
