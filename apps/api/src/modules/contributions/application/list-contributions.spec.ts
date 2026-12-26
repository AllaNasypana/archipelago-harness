import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type {
  GoalReferences,
  GoalSummary,
} from '../../goals/contracts/index.js';
import type { WeekCalendar, WeekStatus } from '../../weeks/contracts/index.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { formatContributionCursor } from './contribution-cursor.js';
import {
  ContributionRepository,
  type ContributionListFilter,
  type NewContribution,
  type StoredContribution,
} from './contribution-repository.js';
import { ListContributions } from './list-contributions.js';

const P1 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c01';
const P2 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c02';
const G1 = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c01';
const G2 = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c02';
const G3 = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c03';
const WEEK = { weekStart: '2026-03-16', weekEnd: '2026-03-22' };
const cid = (n: number) =>
  `5e6f7a8b-8a6f-4c52-9b1a-${n.toString().padStart(12, '0')}`;

class FakeContributionRepository extends ContributionRepository {
  allTimeMinutesByGoal(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  readonly filters: {
    filter: ContributionListFilter;
    tx: TransactionContext;
  }[] = [];
  rows: StoredContribution[] = [];

  constructor(private readonly log: CallLog) {
    super();
  }

  findById(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  delete(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  update(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  list(
    filter: ContributionListFilter,
    tx: TransactionContext,
  ): Promise<StoredContribution[]> {
    this.log.push('list');
    this.filters.push({ filter, tx });
    return Promise.resolve(this.rows.slice(0, filter.take));
  }

  minutesByGoalAndDay(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  total(): Promise<{ totalMinutes: number; count: number }> {
    return Promise.reject(new Error('unused'));
  }

  findByRequestId(): Promise<StoredContribution | null> {
    return Promise.reject(new Error('unused'));
  }

  create(_input: NewContribution): Promise<StoredContribution | null> {
    return Promise.reject(new Error('unused'));
  }
}

const row = (
  n: number,
  goalId = G1,
  date = '2026-03-18',
): StoredContribution => ({
  id: cid(n),
  goalId,
  date,
  durationMinutes: 10 + n,
  note: n % 2 ? `note ${n}` : null,
  version: n,
});

const summaryOf = (goalId: string, projectId = P1): GoalSummary => ({
  id: goalId,
  name: `Goal ${goalId.slice(-2)}`,
  archived: goalId === G3,
  completed: goalId === G2,
  project: {
    id: projectId,
    name: `Project ${projectId.slice(-2)}`,
    archived: false,
  },
});

function setup(
  options: { projectGoalIds?: string[]; finalized?: string[] } = {},
) {
  const log: CallLog = [];
  const workspaces = {
    findWorkspaceIdOf: () => {
      log.push('findWorkspaceIdOf');
      return Promise.resolve('ws-9');
    },
  } as unknown as WorkspaceRepository;
  const repository = new FakeContributionRepository(log);
  const idsCalls: { ref: unknown; tx: TransactionContext }[] = [];
  const summaryCalls: {
    ref: { goalIds: string[]; caller: unknown };
    tx: TransactionContext;
  }[] = [];
  const goals = {
    idsOfProject: (ref: unknown, tx: TransactionContext) => {
      log.push('idsOfProject');
      idsCalls.push({ ref, tx });
      return Promise.resolve(options.projectGoalIds ?? []);
    },
    summariesOf: (
      ref: { goalIds: string[]; caller: unknown },
      tx: TransactionContext,
    ) => {
      log.push('summariesOf');
      summaryCalls.push({ ref, tx });
      return Promise.resolve(
        new Map(
          ref.goalIds.map(
            (id) => [id, summaryOf(id, id === G2 ? P2 : P1)] as const,
          ),
        ),
      );
    },
  } as unknown as GoalReferences;
  const currentWeekCalls: { workspaceId: string; tx: TransactionContext }[] =
    [];
  const calendar = {
    currentWeek: (workspaceId: string, tx: TransactionContext) => {
      log.push('currentWeek');
      currentWeekCalls.push({ workspaceId, tx });
      return Promise.resolve(WEEK);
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
  return {
    log,
    repository,
    idsCalls,
    summaryCalls,
    currentWeekCalls,
    finalizedCalls,
    useCase: new ListContributions(
      new PassThroughUnitOfWork(log),
      new CallerWorkspace(workspaces),
      repository,
      goals,
      calendar,
      weekStatus,
    ),
  };
}

const command = {
  userId: 'user-1',
  from: null as string | null,
  to: null as string | null,
  projectId: null as string | null,
  goalId: null as string | null,
  limit: 25,
  after: null as { date: string; id: string } | null,
};

describe('ListContributions range (US-04-05-api AC-1, AC-3)', () => {
  it('runs one Unit of Work: Workspace, current week, list, then the page reads (AC-1)', async () => {
    const { useCase, repository, log } = setup();
    repository.rows = [row(1)];

    await useCase.execute(command);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'currentWeek',
      'list',
      'summariesOf',
      'finalizedOf',
      'uow.commit',
    ]);
  });

  it('uses the current week of the caller Workspace when neither date is given (AC-1)', async () => {
    const { useCase, repository, currentWeekCalls } = setup();

    await useCase.execute(command);

    expect(currentWeekCalls.map((call) => call.workspaceId)).toEqual(['ws-9']);
    expect(repository.filters[0]!.filter).toMatchObject({
      workspaceId: 'ws-9',
      from: WEEK.weekStart,
      to: WEEK.weekEnd,
    });
    expect(repository.filters[0]!.tx).toBe(currentWeekCalls[0]!.tx);
  });

  it.each([
    ['from only', { from: '2026-01-01', to: null }],
    ['to only', { from: null, to: '2026-02-01' }],
    ['both', { from: '2026-01-01', to: '2026-02-01' }],
  ])(
    'keeps the given dates and skips the current week: %s (AC-3)',
    async (_name, range) => {
      const { useCase, repository, log } = setup();

      await useCase.execute({ ...command, ...range });

      expect(log).not.toContain('currentWeek');
      expect(repository.filters[0]!.filter).toMatchObject(range);
    },
  );
});

describe('ListContributions Goal filter (US-04-05-api AC-3, AC-5, D-04-06)', () => {
  it('passes goalIds null and reads no Project Goals when neither filter is given (AC-3)', async () => {
    const { useCase, repository, idsCalls } = setup();

    await useCase.execute(command);

    expect(repository.filters[0]!.filter.goalIds).toBeNull();
    expect(idsCalls).toEqual([]);
  });

  it('asks the goals contract for the Project Goal IDs with the caller (AC-3)', async () => {
    const { useCase, repository, idsCalls } = setup({
      projectGoalIds: [G1, G2],
    });

    await useCase.execute({ ...command, projectId: P1 });

    expect(idsCalls[0]!.ref).toEqual({
      projectId: P1,
      caller: { userId: 'user-1', workspaceId: 'ws-9' },
    });
    expect(repository.filters[0]!.filter.goalIds).toEqual([G1, G2]);
  });

  it('narrows to the Goal when it is in the Project set (AC-3)', async () => {
    const { useCase, repository } = setup({ projectGoalIds: [G1, G2] });

    await useCase.execute({ ...command, projectId: P1, goalId: G2 });

    expect(repository.filters[0]!.filter.goalIds).toEqual([G2]);
  });

  it('answers an empty page without reading Contributions when the Goal is not in the Project set (AC-5)', async () => {
    const { useCase, repository, log } = setup({ projectGoalIds: [G1] });

    const page = await useCase.execute({
      ...command,
      projectId: P1,
      goalId: G3,
    });

    expect(page).toEqual({ items: [], nextCursor: null });
    expect(repository.filters).toEqual([]);
    expect(log).not.toContain('list');
  });

  it('answers an empty page without reading Contributions when the Project has no Goal (AC-5)', async () => {
    const { useCase, repository } = setup({ projectGoalIds: [] });

    const page = await useCase.execute({ ...command, projectId: P1 });

    expect(page).toEqual({ items: [], nextCursor: null });
    expect(repository.filters).toEqual([]);
  });

  it('uses [goalId] alone without reading the Project (AC-3)', async () => {
    const { useCase, repository, idsCalls } = setup();

    await useCase.execute({ ...command, goalId: G3 });

    expect(repository.filters[0]!.filter.goalIds).toEqual([G3]);
    expect(idsCalls).toEqual([]);
  });
});

describe('ListContributions paging (US-04-05-api AC-1)', () => {
  it('reads limit + 1 rows with the cursor position as given (AC-1)', async () => {
    const { useCase, repository } = setup();
    const after = { date: '2026-03-18', id: cid(9) };

    await useCase.execute({ ...command, limit: 5, after });

    expect(repository.filters[0]!.filter).toMatchObject({ take: 6, after });
  });

  it('answers nextCursor of the last kept row when a row follows, and drops the extra row (AC-1)', async () => {
    const { useCase, repository } = setup();
    repository.rows = [
      row(1, G1, '2026-03-20'),
      row(2, G1, '2026-03-19'),
      row(3),
    ];

    const page = await useCase.execute({ ...command, limit: 2 });

    expect(page.items.map((item) => item.id)).toEqual([cid(1), cid(2)]);
    expect(page.nextCursor).toBe(
      formatContributionCursor({ date: '2026-03-19', id: cid(2) }),
    );
  });

  it('answers nextCursor null when exactly limit rows exist (AC-1)', async () => {
    const { useCase, repository } = setup();
    repository.rows = [row(1), row(2)];

    const page = await useCase.execute({ ...command, limit: 2 });

    expect(page.items).toHaveLength(2);
    expect(page.nextCursor).toBeNull();
  });

  it('answers an empty page and reads neither Goals nor weeks when no row matches (AC-1)', async () => {
    const { useCase, log } = setup();

    const page = await useCase.execute(command);

    expect(page).toEqual({ items: [], nextCursor: null });
    expect(log).not.toContain('summariesOf');
    expect(log).not.toContain('finalizedOf');
  });
});

describe('ListContributions items (US-04-05-api AC-2)', () => {
  it('reads Goals once for the distinct Goal IDs and weeks once for the distinct dates, in the caller transaction (AC-2)', async () => {
    const { useCase, repository, summaryCalls, finalizedCalls, log } = setup();
    repository.rows = [
      row(1, G1, '2026-03-18'),
      row(2, G2, '2026-03-18'),
      row(3, G1, '2026-03-10'),
    ];

    await useCase.execute(command);

    expect(log.filter((name) => name === 'summariesOf')).toHaveLength(1);
    expect(log.filter((name) => name === 'finalizedOf')).toHaveLength(1);
    expect(summaryCalls[0]!.ref).toEqual({
      goalIds: [G1, G2],
      caller: { userId: 'user-1', workspaceId: 'ws-9' },
    });
    expect(finalizedCalls[0]!.ref).toEqual({
      workspaceId: 'ws-9',
      dates: ['2026-03-18', '2026-03-10'],
    });
    expect(summaryCalls[0]!.tx).toBe(repository.filters[0]!.tx);
    expect(finalizedCalls[0]!.tx).toBe(repository.filters[0]!.tx);
  });

  it('answers items in row order with their Goal, Project, version and weekFinalized (AC-2)', async () => {
    const { useCase, repository } = setup({ finalized: ['2026-03-10'] });
    repository.rows = [
      row(1, G1, '2026-03-18'),
      row(2, G2, '2026-03-10'),
      row(3, G3, '2026-03-10'),
    ];

    const page = await useCase.execute(command);

    expect(page.items).toEqual([
      {
        id: cid(1),
        date: '2026-03-18',
        durationMinutes: 11,
        note: 'note 1',
        version: 1,
        goal: { id: G1, name: 'Goal 01', archived: false, completed: false },
        project: { id: P1, name: 'Project 01', archived: false },
        weekFinalized: false,
      },
      {
        id: cid(2),
        date: '2026-03-10',
        durationMinutes: 12,
        note: null,
        version: 2,
        goal: { id: G2, name: 'Goal 02', archived: false, completed: true },
        project: { id: P2, name: 'Project 02', archived: false },
        weekFinalized: true,
      },
      expect.objectContaining({
        id: cid(3),
        goal: { id: G3, name: 'Goal 03', archived: true, completed: false },
        weekFinalized: true,
      }),
    ]);
  });

  it('carries no workspaceId, requestId or goalId beside the nested Goal (AC-2)', async () => {
    const { useCase, repository } = setup();
    repository.rows = [row(1)];

    const [item] = (await useCase.execute(command)).items;

    expect(Object.keys(item!).sort()).toEqual([
      'date',
      'durationMinutes',
      'goal',
      'id',
      'note',
      'project',
      'version',
      'weekFinalized',
    ]);
  });
});

describe('ListContributions failures (US-04-05-api AC-1, AC-2)', () => {
  it('lets a current-week failure through and reads no Contribution (AC-1)', async () => {
    const { repository } = setup();
    const failure = new Error('weeks: no timezone entry for the instant');
    const calendar = {
      currentWeek: () => Promise.reject(failure),
    } as unknown as WeekCalendar;
    const withFailure = new ListContributions(
      new PassThroughUnitOfWork([]),
      new CallerWorkspace({
        findWorkspaceIdOf: () => Promise.resolve('ws-9'),
      } as unknown as WorkspaceRepository),
      repository,
      {} as GoalReferences,
      calendar,
      {} as WeekStatus,
    );

    await expect(withFailure.execute(command)).rejects.toBe(failure);
    expect(repository.filters).toEqual([]);
  });
});
