import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { WeekCalendar, WeekStatus } from '../../weeks/contracts/index.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import {
  CallerWorkspace,
  MembershipMissingError,
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import {
  GoalRepository,
  type GoalView,
  type ProgressEventRow,
} from './goal-repository.js';
import { ListGoalProgressEvents } from './list-goal-progress-events.js';
import {
  formatProgressEventCursor,
  type ProgressEventCursor,
} from './progress-event-cursor.js';

const GOAL_ID = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const eid = (n: number) =>
  `5e6f7a8b-8a6f-4c52-9b1a-${n.toString().padStart(12, '0')}`;
const unused = () => Promise.reject(new Error('unused'));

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

  findRefsByIds() {
    return Promise.reject(new Error('unused'));
  }

  findManyForShare() {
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

  readonly finds: { id: string; tx: TransactionContext }[] = [];
  readonly pageQueries: {
    query: Parameters<GoalRepository['progressEventPageOf']>[0];
    tx: TransactionContext;
  }[] = [];
  found: { workspaceId: string; goal: GoalView } | null = null;
  rows: ProgressEventRow[] = [];
  totalCount = 0;

  constructor(private readonly log: CallLog) {
    super();
  }

  findById(id: string, tx: TransactionContext) {
    this.log.push('findById');
    this.finds.push({ id, tx });
    return Promise.resolve(this.found);
  }

  goalIdsWithProgressIn() {
    return Promise.reject(new Error('unused'));
  }

  startAndEndProgressOf() {
    return Promise.reject(new Error('unused'));
  }

  progressEventPageOf(
    query: Parameters<GoalRepository['progressEventPageOf']>[0],
    tx: TransactionContext,
  ) {
    this.log.push('progressEventPageOf');
    this.pageQueries.push({ query, tx });
    return Promise.resolve({
      rows: this.rows.slice(0, query.take),
      totalCount: this.totalCount,
    });
  }

  create = unused;
  update = unused;
  archive = unused;
  restore = unused;
  complete = unused;
  reopen = unused;
  setProgress = unused;
  appendProgressEvent = unused;
  list = unused;
  countByProject = unused;
  findForShare = unused;
  idsOfProject = unused;
  summariesOf = unused;
  transitionsOf = unused;
}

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

/** Event `n`: newer for a smaller `n`, as the page is newest first. */
const row = (n: number): ProgressEventRow => ({
  id: eid(n),
  previousProgress: n,
  newProgress: n + 1,
  note: n % 2 ? `note ${n}` : null,
  occurredAt: new Date(Date.UTC(2026, 2, 20, 12, 0, 0, 100 - n)),
});

const weekOf = (instant: Date) => ({
  weekStart: instant.getUTCDate() >= 20 ? '2026-03-16' : '2026-03-09',
  timeZone: 'UTC',
});

function setup(
  options: {
    workspaceId?: string | null;
    weeks?: (instants: Date[]) => { weekStart: string; timeZone: string }[];
    finalized?: string[];
  } = {},
) {
  const log: CallLog = [];
  const workspaceId =
    options.workspaceId === undefined ? 'ws-9' : options.workspaceId;
  const workspaces = {
    findWorkspaceIdOf: () => {
      log.push('findWorkspaceIdOf');
      return Promise.resolve(workspaceId);
    },
  } as unknown as WorkspaceRepository;
  const weekCalls: {
    workspaceId: string;
    instants: Date[];
    tx: TransactionContext;
  }[] = [];
  const weekCalendar = {
    weeksOfInstants: (id: string, instants: Date[], tx: TransactionContext) => {
      log.push('weeksOfInstants');
      weekCalls.push({ workspaceId: id, instants, tx });
      return Promise.resolve(
        (options.weeks ?? ((list) => list.map(weekOf)))(instants),
      );
    },
  } as unknown as WeekCalendar;
  const finalizedCalls: {
    ref: { workspaceId: string; dates: string[] };
    tx: TransactionContext;
  }[] = [];
  const weekStatus = {
    finalizedOf: (
      ref: { workspaceId: string; dates: string[] },
      tx: TransactionContext,
    ) => {
      log.push('finalizedOf');
      finalizedCalls.push({ ref, tx });
      return Promise.resolve(new Set(options.finalized ?? []));
    },
  } as unknown as WeekStatus;
  const goals = new FakeGoalRepository(log);
  goals.found = { workspaceId: 'ws-9', goal: view() };
  const useCase = new ListGoalProgressEvents(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    goals,
    weekCalendar,
    weekStatus,
  );
  return { log, goals, weekCalls, finalizedCalls, useCase };
}

const command = {
  userId: 'user-1',
  goalId: GOAL_ID,
  limit: 10,
  after: null as ProgressEventCursor | null,
};

describe('ListGoalProgressEvents page (US-05-04-api AC-1)', () => {
  it('runs Workspace lookup, Goal load, page read, weeks and finalized in one UnitOfWork, in that order (AC-1)', async () => {
    const { log, goals, useCase } = setup();
    goals.rows = [row(1)];

    await useCase.execute(command);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findById',
      'progressEventPageOf',
      'weeksOfInstants',
      'finalizedOf',
      'uow.commit',
    ]);
  });

  it('asks for limit + 1 rows of the Goal in the caller Workspace after the cursor, in the same transaction (AC-1)', async () => {
    const { goals, weekCalls, useCase } = setup();
    const after = { occurredAt: row(5).occurredAt, id: eid(5) };
    goals.rows = [row(6)];

    await useCase.execute({ ...command, limit: 3, after });

    expect(goals.pageQueries).toHaveLength(1);
    expect(goals.pageQueries[0]!.query).toEqual({
      goalId: GOAL_ID,
      workspaceId: 'ws-9',
      after,
      take: 4,
    });
    expect(goals.pageQueries[0]!.tx).toBe(goals.finds[0]!.tx);
    expect(weekCalls[0]!.tx).toBe(goals.finds[0]!.tx);
  });

  it('keeps limit rows and answers the cursor of the last kept one when one more exists (AC-1)', async () => {
    const { goals, useCase } = setup();
    goals.rows = [row(1), row(2), row(3), row(4)];
    goals.totalCount = 4;

    const page = await useCase.execute({ ...command, limit: 3 });

    expect(page.items.map((item) => item.id)).toEqual([eid(1), eid(2), eid(3)]);
    expect(page.nextCursor).toBe(
      formatProgressEventCursor({
        occurredAt: row(3).occurredAt,
        id: eid(3),
      }),
    );
  });

  it('answers a null cursor when exactly limit rows exist (AC-1)', async () => {
    const { goals, useCase } = setup();
    goals.rows = [row(1), row(2), row(3)];

    const page = await useCase.execute({ ...command, limit: 3 });

    expect(page.items).toHaveLength(3);
    expect(page.nextCursor).toBeNull();
  });

  it('passes totalCount through, also when it exceeds the page (AC-1)', async () => {
    const { goals, useCase } = setup();
    goals.rows = [row(1), row(2)];
    goals.totalCount = 25;

    await expect(useCase.execute(command)).resolves.toMatchObject({
      totalCount: 25,
    });
  });

  it('answers an empty page with the count and reads no week and no finalized state (AC-1)', async () => {
    const { goals, log, weekCalls, finalizedCalls, useCase } = setup();
    goals.rows = [];
    goals.totalCount = 7;

    await expect(useCase.execute(command)).resolves.toEqual({
      items: [],
      nextCursor: null,
      totalCount: 7,
    });
    expect(weekCalls).toEqual([]);
    expect(finalizedCalls).toEqual([]);
    expect(log).not.toContain('weeksOfInstants');
  });

  it('answers a Goal with no Event as an empty page and a zero count (AC-1)', async () => {
    const { useCase } = setup();

    await expect(useCase.execute(command)).resolves.toEqual({
      items: [],
      nextCursor: null,
      totalCount: 0,
    });
  });
});

describe('ListGoalProgressEvents items (US-05-04-api AC-2, AC-3)', () => {
  it('returns the stored fields of each Event with its week, timezone and flag (AC-2)', async () => {
    const { goals, useCase } = setup({ finalized: ['2026-03-16'] });
    goals.rows = [row(1)];
    goals.totalCount = 1;

    const page = await useCase.execute(command);

    expect(page.items).toEqual([
      {
        id: eid(1),
        previousProgress: 1,
        newProgress: 2,
        note: 'note 1',
        occurredAt: row(1).occurredAt,
        weekStart: '2026-03-16',
        timeZone: 'UTC',
        finalized: true,
      },
    ]);
  });

  it('reads the weeks once for the kept Events only, in page order, and the finalized state once for the distinct weeks (AC-3)', async () => {
    const { goals, weekCalls, finalizedCalls, useCase } = setup();
    goals.rows = [row(1), row(2), row(3)];

    await useCase.execute({ ...command, limit: 2 });

    expect(weekCalls).toHaveLength(1);
    expect(weekCalls[0]!.workspaceId).toBe('ws-9');
    expect(weekCalls[0]!.instants).toEqual(
      [row(1), row(2)].map((r) => r.occurredAt),
    );
    expect(finalizedCalls).toHaveLength(1);
    expect(finalizedCalls[0]!.ref).toEqual({
      workspaceId: 'ws-9',
      dates: ['2026-03-16'],
    });
  });

  it('marks each Event by its own week: a finalized and an open week in one page (AC-3)', async () => {
    const { goals, useCase } = setup({
      weeks: (instants) =>
        instants.map((_, index) => ({
          weekStart: index === 0 ? '2026-03-16' : '2026-03-09',
          timeZone: 'UTC',
        })),
      finalized: ['2026-03-09'],
    });
    goals.rows = [row(1), row(2), row(3)];

    const page = await useCase.execute(command);

    expect(page.items.map((item) => item.finalized)).toEqual([
      false,
      true,
      true,
    ]);
    expect(page.items.map((item) => item.weekStart)).toEqual([
      '2026-03-16',
      '2026-03-09',
      '2026-03-09',
    ]);
  });

  it('labels each Event with the timezone its own week reports (AC-3)', async () => {
    const { goals, useCase } = setup({
      weeks: (instants) =>
        instants.map((_, index) => ({
          weekStart: '2026-11-02',
          timeZone: index === 0 ? 'America/New_York' : 'UTC',
        })),
    });
    goals.rows = [row(1), row(2)];

    const page = await useCase.execute(command);

    expect(page.items.map((item) => item.timeZone)).toEqual([
      'America/New_York',
      'UTC',
    ]);
  });
});

describe('ListGoalProgressEvents access and lifecycle (US-05-04-api AC-4)', () => {
  it('rejects with WorkspaceResourceNotFoundError("goal") for an unknown ID and reads no Event (AC-4)', async () => {
    const { goals, log, useCase } = setup();
    goals.found = null;

    const error: unknown = await useCase
      .execute(command)
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect((error as WorkspaceResourceNotFoundError).resourceType).toBe('goal');
    expect(goals.pageQueries).toEqual([]);
    expect(log).not.toContain('weeksOfInstants');
  });

  it('rejects with WorkspaceAccessDeniedError for a Goal of another Workspace and reads no Event (AC-4)', async () => {
    const { goals, log, useCase } = setup();
    goals.found = { workspaceId: 'ws-2', goal: view() };

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      WorkspaceAccessDeniedError,
    );
    expect(goals.pageQueries).toEqual([]);
    expect(log).not.toContain('finalizedOf');
  });

  it('rethrows MembershipMissingError without loading the Goal (AC-4)', async () => {
    const { goals, useCase } = setup({ workspaceId: null });

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      MembershipMissingError,
    );
    expect(goals.finds).toEqual([]);
  });

  it.each([
    ['Completed', { status: 'completed' as const, progress: 100 }],
    ['Archived', { archived: true }],
    [
      'Archived and Completed',
      { archived: true, status: 'completed' as const },
    ],
  ])('reads the history of a %s Goal (AC-4)', async (_name, overrides) => {
    const { goals, useCase } = setup();
    goals.found = { workspaceId: 'ws-9', goal: view(overrides) };
    goals.rows = [row(1)];
    goals.totalCount = 1;

    const page = await useCase.execute(command);

    expect(page.items).toHaveLength(1);
    expect(page.totalCount).toBe(1);
  });
});
