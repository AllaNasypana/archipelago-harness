import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import { CallerWorkspace } from '../../workspaces/application/caller-workspace.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import { formatGoalCursor } from './goal-cursor.js';
import {
  GoalRepository,
  type GoalView,
  type ProjectGoalCount,
} from './goal-repository.js';
import { ListGoals } from './list-goals.js';

type ListQuery = Parameters<GoalRepository['list']>[0];
type Summary = { id: string; name: string; archived: boolean };

const P1 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const P2 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c22';
const goalId = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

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

  readonly queries: { query: ListQuery; tx: TransactionContext }[] = [];
  rows: GoalView[] = [];

  constructor(private readonly log: CallLog) {
    super();
  }

  create(): Promise<GoalView> {
    return Promise.reject(new Error('unused'));
  }

  countByProject(): Promise<ProjectGoalCount[]> {
    return Promise.reject(new Error('unused'));
  }

  findById(): Promise<{ workspaceId: string; goal: GoalView } | null> {
    return Promise.reject(new Error('unused'));
  }

  list(query: ListQuery, tx: TransactionContext): Promise<GoalView[]> {
    this.log.push('list');
    this.queries.push({ query, tx });
    return Promise.resolve(this.rows.slice(0, query.take));
  }
}

const view = (n: number, projectId = P1): GoalView => ({
  id: goalId(n),
  projectId,
  name: `Goal ${n}`,
  description: null,
  priority: 'P1',
  status: 'active',
  archived: false,
  archivedWithProject: false,
  progress: 0,
  deadline: null,
  version: 1,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
});

const summaries: Record<string, Summary> = {
  [P1]: { id: P1, name: 'Health', archived: false },
  [P2]: { id: P2, name: 'Career', archived: true },
};

function setup(workspaceId: string | null = 'ws-1') {
  const log: CallLog = [];
  const lookups: { userId: string; tx: TransactionContext }[] = [];
  const calls: {
    ref: {
      projectIds: string[];
      caller: { userId: string; workspaceId: string };
    };
    tx: TransactionContext;
  }[] = [];
  let failure: Error | null = null;
  const workspaces = {
    findWorkspaceIdOf: (userId: string, tx: TransactionContext) => {
      log.push('findWorkspaceIdOf');
      lookups.push({ userId, tx });
      return Promise.resolve(workspaceId);
    },
  } as unknown as WorkspaceRepository;
  const projectReferences = {
    summariesOf: (
      ref: (typeof calls)[number]['ref'],
      tx: TransactionContext,
    ) => {
      log.push('summariesOf');
      calls.push({ ref, tx });
      if (failure) return Promise.reject(failure);
      return Promise.resolve(
        new Map(ref.projectIds.map((id) => [id, summaries[id]!])),
      );
    },
  } as unknown as ProjectReferences;
  const goals = new FakeGoalRepository(log);
  const useCase = new ListGoals(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    goals,
    projectReferences,
  );
  return {
    log,
    lookups,
    calls,
    goals,
    useCase,
    failWith: (error: Error) => {
      failure = error;
    },
  };
}

const command = (
  overrides: Partial<Parameters<ListGoals['execute']>[0]> = {},
): Parameters<ListGoals['execute']>[0] => ({
  userId: 'user-1',
  view: 'active',
  status: null,
  projectId: null,
  priority: null,
  limit: 2,
  after: null,
  ...overrides,
});

describe('ListGoals (AC-1 to AC-5)', () => {
  it('passes the Workspace of the user, every filter, the cursor and take = limit + 1 (AC-1, AC-2, AC-3)', async () => {
    const { goals, useCase } = setup('ws-9');
    const after = { priority: 'P2' as const, name: 'a', id: goalId(1) };

    await useCase.execute(
      command({
        view: 'all',
        status: 'completed',
        projectId: P2,
        priority: 'P3',
        limit: 5,
        after,
      }),
    );

    expect(goals.queries.map((entry) => entry.query)).toEqual([
      {
        workspaceId: 'ws-9',
        view: 'all',
        status: 'completed',
        projectId: P2,
        priority: 'P3',
        after,
        take: 6,
      },
    ]);
  });

  it('passes absent filters as null (AC-2)', async () => {
    const { goals, useCase } = setup();

    await useCase.execute(command());

    expect(goals.queries[0]!.query).toMatchObject({
      view: 'active',
      status: null,
      projectId: null,
      priority: null,
      after: null,
    });
  });

  it('looks up the Workspace, lists and reads the Projects in one transaction, in that order (AC-4)', async () => {
    const { log, lookups, calls, goals, useCase } = setup();
    goals.rows = [view(1)];

    await useCase.execute(command());

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'list',
      'summariesOf',
      'uow.commit',
    ]);
    expect(goals.queries[0]!.tx).toBe(lookups[0]!.tx);
    expect(calls[0]!.tx).toBe(lookups[0]!.tx);
  });

  it('reads the Projects with ONE summariesOf call over the unique projectIds and the caller (AC-4)', async () => {
    const { calls, goals, useCase } = setup('ws-7');
    goals.rows = [view(1, P1), view(2, P2), view(3, P1)];

    await useCase.execute(command({ limit: 5 }));

    expect(calls).toHaveLength(1);
    expect([...calls[0]!.ref.projectIds].sort()).toEqual([P1, P2].sort());
    expect(calls[0]!.ref.caller).toEqual({
      userId: 'user-1',
      workspaceId: 'ws-7',
    });
  });

  it("merges each Goal with its Project's summary and keeps the stored fields (AC-4)", async () => {
    const { goals, useCase } = setup();
    goals.rows = [view(1, P1), view(2, P2)];

    const page = await useCase.execute(command());

    expect(page.items).toEqual([
      { ...view(1, P1), project: summaries[P1] },
      { ...view(2, P2), project: summaries[P2] },
    ]);
  });

  it('answers a null nextCursor when fewer than limit rows exist (AC-3)', async () => {
    const { goals, useCase } = setup();
    goals.rows = [view(1)];

    const page = await useCase.execute(command());

    expect(page.items).toHaveLength(1);
    expect(page.nextCursor).toBeNull();
  });

  it('answers a null nextCursor when exactly limit rows exist (AC-3)', async () => {
    const { goals, useCase } = setup();
    goals.rows = [view(1), view(2)];

    const page = await useCase.execute(command());

    expect(page.items).toHaveLength(2);
    expect(page.nextCursor).toBeNull();
  });

  it('drops the extra row and points the cursor at the last kept item when limit + 1 rows exist (AC-3)', async () => {
    const { goals, useCase } = setup();
    goals.rows = [view(1), view(2), view(3)];

    const page = await useCase.execute(command());

    expect(page.items.map((item) => item.id)).toEqual([goalId(1), goalId(2)]);
    expect(page.nextCursor).toBe(formatGoalCursor(view(2)));
  });

  it('reads no Project of the dropped extra row (AC-4)', async () => {
    const { calls, goals, useCase } = setup();
    goals.rows = [view(1, P1), view(2, P1), view(3, P2)];

    await useCase.execute(command());

    expect(calls[0]!.ref.projectIds).toEqual([P1]);
  });

  it('answers an empty page and makes NO summariesOf call for no rows (AC-5)', async () => {
    const { log, calls, useCase } = setup();

    await expect(useCase.execute(command())).resolves.toEqual({
      items: [],
      nextCursor: null,
    });
    expect(calls).toEqual([]);
    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'list',
      'uow.commit',
    ]);
  });

  it('rethrows a summariesOf rejection unchanged (AC-4)', async () => {
    const { goals, useCase, failWith } = setup();
    goals.rows = [view(1)];
    const failure = new Error('Project is missing');
    failWith(failure);

    await expect(useCase.execute(command())).rejects.toBe(failure);
  });
});
