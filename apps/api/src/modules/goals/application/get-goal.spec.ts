import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { WeekCalendar } from '../../weeks/contracts/index.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import {
  CallerWorkspace,
  MembershipMissingError,
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import { GetGoal } from './get-goal.js';
import {
  GoalRepository,
  type GoalView,
  type ProjectGoalCount,
} from './goal-repository.js';

const GOAL_ID = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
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

  readonly finds: { id: string; tx: TransactionContext }[] = [];
  found: { workspaceId: string; goal: GoalView } | null = null;

  constructor(private readonly log: CallLog) {
    super();
  }

  create(): Promise<GoalView> {
    return Promise.reject(new Error('unused'));
  }

  countByProject(): Promise<ProjectGoalCount[]> {
    return Promise.reject(new Error('unused'));
  }

  findById(id: string, tx: TransactionContext) {
    this.log.push('findById');
    this.finds.push({ id, tx });
    return Promise.resolve(this.found);
  }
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
  progress: 100,
  deadline: '2026-06-15',
  version: 4,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  ...overrides,
});

const summary = { id: PROJECT_ID, name: 'Health', archived: true };

function setup(
  workspaceId: string | null = 'ws-1',
  today: () => Promise<string> = () => Promise.resolve('2026-06-15'),
) {
  const log: CallLog = [];
  const lookups: { userId: string; tx: TransactionContext }[] = [];
  const summaries: {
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
    summaryOf: (
      ref: (typeof summaries)[number]['ref'],
      tx: TransactionContext,
    ) => {
      log.push('summaryOf');
      summaries.push({ ref, tx });
      return Promise.resolve(summary);
    },
  } as unknown as ProjectReferences;
  const todays: { workspaceId: string; tx: TransactionContext }[] = [];
  const weekCalendar = {
    today: (id: string, tx: TransactionContext) => {
      log.push('today');
      todays.push({ workspaceId: id, tx });
      return today();
    },
  } as unknown as WeekCalendar;
  const goals = new FakeGoalRepository(log);
  const useCase = new GetGoal(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    goals,
    projectReferences,
    weekCalendar,
  );
  return { log, lookups, summaries, todays, goals, useCase };
}

const command = { userId: 'user-1', goalId: GOAL_ID };

describe('GetGoal (AC-1, AC-4)', () => {
  it("returns the stored Goal view with the Project summary of the Goal's Project (AC-1)", async () => {
    const { goals, useCase } = setup('ws-1');
    goals.found = { workspaceId: 'ws-1', goal: view() };

    await expect(useCase.execute(command)).resolves.toEqual({
      ...view(),
      project: summary,
      overdue: false,
    });
  });

  it('asks for the summary of goal.projectId with the caller, in the same transaction (AC-1)', async () => {
    const { lookups, summaries, goals, useCase } = setup('ws-9');
    goals.found = { workspaceId: 'ws-9', goal: view() };

    await useCase.execute(command);

    expect(summaries.map((entry) => entry.ref)).toEqual([
      {
        projectId: PROJECT_ID,
        caller: { userId: 'user-1', workspaceId: 'ws-9' },
      },
    ]);
    expect(summaries[0]!.tx).toBe(lookups[0]!.tx);
    expect(goals.finds[0]).toMatchObject({ id: GOAL_ID, tx: lookups[0]!.tx });
  });

  it('runs Workspace lookup, Goal load, Project summary and today in one UnitOfWork, in that order (AC-1)', async () => {
    const { log, goals, useCase } = setup();
    goals.found = { workspaceId: 'ws-1', goal: view() };

    await useCase.execute(command);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findById',
      'summaryOf',
      'today',
      'uow.commit',
    ]);
  });

  it('keeps stored status and archived flag as they are, not derived from progress (AC-1)', async () => {
    const { goals, useCase } = setup();
    goals.found = {
      workspaceId: 'ws-1',
      goal: view({ progress: 100, status: 'active', archived: true }),
    };

    await expect(useCase.execute(command)).resolves.toMatchObject({
      progress: 100,
      status: 'active',
      archived: true,
    });
  });

  it('rejects with WorkspaceResourceNotFoundError("goal") for an unknown ID and reads no Project (AC-4)', async () => {
    const { summaries, useCase } = setup();

    const error: unknown = await useCase
      .execute(command)
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect((error as WorkspaceResourceNotFoundError).resourceType).toBe('goal');
    expect(summaries).toEqual([]);
  });

  it('rejects with WorkspaceAccessDeniedError for a Goal of another Workspace and reads no Project (AC-4)', async () => {
    const { summaries, goals, useCase } = setup('ws-1');
    goals.found = { workspaceId: 'ws-2', goal: view() };

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      WorkspaceAccessDeniedError,
    );
    expect(summaries).toEqual([]);
  });

  it('rethrows MembershipMissingError without loading the Goal (AC-4)', async () => {
    const { goals, useCase } = setup(null);

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      MembershipMissingError,
    );
    expect(goals.finds).toEqual([]);
  });
});

describe('GetGoal overdue (AC-1, AC-2, AC-3, AC-6, AC-7)', () => {
  it('reads today of the caller Workspace in the same transaction (AC-1)', async () => {
    const { lookups, todays, goals, useCase } = setup('ws-9');
    goals.found = { workspaceId: 'ws-9', goal: view() };

    await useCase.execute(command);

    expect(todays).toHaveLength(1);
    expect(todays[0]!.workspaceId).toBe('ws-9');
    expect(todays[0]!.tx).toBe(lookups[0]!.tx);
  });

  it('is overdue for an Active Goal with a past Deadline under an archived Project (AC-1)', async () => {
    const { goals, useCase } = setup();
    goals.found = {
      workspaceId: 'ws-1',
      goal: view({ deadline: '2026-06-14' }),
    };

    await expect(useCase.execute(command)).resolves.toMatchObject({
      project: { archived: true },
      overdue: true,
    });
  });

  it.each([
    ['the Deadline is today', { deadline: '2026-06-15' }],
    ['the Deadline is in the future', { deadline: '2026-06-16' }],
    ['there is no Deadline', { deadline: null }],
    ['the Goal is Completed', { status: 'completed' as const }],
    ['the Goal is archived', { archived: true }],
  ])('is not overdue when %s (AC-2)', async (_label, overrides) => {
    const { goals, useCase } = setup();
    goals.found = {
      workspaceId: 'ws-1',
      goal: view({ deadline: '2026-06-14', ...overrides }),
    };

    const result = await useCase.execute(command);

    expect(result.overdue).toBe(false);
  });

  it('keeps status, archived flag and version as stored when the Goal is overdue (AC-3)', async () => {
    const { goals, useCase } = setup();
    const stored = view({ deadline: '2026-06-14' });
    goals.found = { workspaceId: 'ws-1', goal: stored };

    await expect(useCase.execute(command)).resolves.toMatchObject({
      overdue: true,
      status: stored.status,
      archived: stored.archived,
      version: stored.version,
    });
  });

  it('reads no today for an unknown ID, another Workspace or a missing membership (AC-6)', async () => {
    const unknown = setup();
    await expect(unknown.useCase.execute(command)).rejects.toBeInstanceOf(
      WorkspaceResourceNotFoundError,
    );
    const foreign = setup('ws-1');
    foreign.goals.found = { workspaceId: 'ws-2', goal: view() };
    await expect(foreign.useCase.execute(command)).rejects.toBeInstanceOf(
      WorkspaceAccessDeniedError,
    );
    const noMembership = setup(null);
    await expect(noMembership.useCase.execute(command)).rejects.toBeInstanceOf(
      MembershipMissingError,
    );

    expect(unknown.todays).toEqual([]);
    expect(foreign.todays).toEqual([]);
    expect(noMembership.todays).toEqual([]);
  });

  it('rejects with the error of today and returns no view, no fallback zone (AC-7)', async () => {
    const failure = new Error('weeks: no timezone entry for the instant');
    const { goals, useCase } = setup('ws-1', () => Promise.reject(failure));
    goals.found = { workspaceId: 'ws-1', goal: view() };

    await expect(useCase.execute(command)).rejects.toBe(failure);
  });
});
