import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import type { WeekCalendar } from '../../weeks/contracts/index.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import { CallerWorkspace } from '../../workspaces/contracts/index.js';
import {
  ContributionRepository,
  type ContributionTotalFilter,
  type StoredContribution,
} from './contribution-repository.js';
import { GetContributionTotal } from './get-contribution-total.js';

const P1 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c01';
const G1 = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c01';
const G2 = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c02';
const G3 = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c03';
const X1 = '5e6f7a8b-8a6f-4c52-9b1a-2f7f2d0a1c01';
const WEEK = { weekStart: '2026-03-16', weekEnd: '2026-03-22' };

class FakeContributionRepository extends ContributionRepository {
  allTimeMinutesByGoal(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  readonly calls: {
    filter: ContributionTotalFilter;
    tx: TransactionContext;
  }[] = [];
  answer = { totalMinutes: 125, count: 4 };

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

  minutesByGoalAndDay(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  total(filter: ContributionTotalFilter, tx: TransactionContext) {
    this.log.push('total');
    this.calls.push({ filter, tx });
    return Promise.resolve(this.answer);
  }

  list(): Promise<StoredContribution[]> {
    return Promise.reject(new Error('unused'));
  }

  findByRequestId(): Promise<StoredContribution | null> {
    return Promise.reject(new Error('unused'));
  }

  create(): Promise<StoredContribution | null> {
    return Promise.reject(new Error('unused'));
  }
}

function setup(projectGoalIds: string[] = []) {
  const log: CallLog = [];
  const workspaces = {
    findWorkspaceIdOf: () => {
      log.push('findWorkspaceIdOf');
      return Promise.resolve('ws-9');
    },
  } as unknown as WorkspaceRepository;
  const repository = new FakeContributionRepository(log);
  const goals = {
    idsOfProject: () => {
      log.push('idsOfProject');
      return Promise.resolve(projectGoalIds);
    },
  } as unknown as GoalReferences;
  const calendar = {
    currentWeek: () => {
      log.push('currentWeek');
      return Promise.resolve(WEEK);
    },
  } as unknown as WeekCalendar;
  return {
    log,
    repository,
    useCase: new GetContributionTotal(
      new PassThroughUnitOfWork(log),
      new CallerWorkspace(workspaces),
      repository,
      goals,
      calendar,
    ),
  };
}

const command = {
  userId: 'user-1',
  from: null as string | null,
  to: null as string | null,
  projectId: null as string | null,
  goalId: null as string | null,
  excludeId: null as string | null,
};

describe('GetContributionTotal range (US-04-06-api AC-1)', () => {
  it('runs one Unit of Work: Workspace, current week, total (AC-1)', async () => {
    const { useCase, log } = setup();

    await useCase.execute(command);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'currentWeek',
      'total',
      'uow.commit',
    ]);
  });

  it('answers the current week as the applied range with the repository sums (AC-1)', async () => {
    const { useCase, repository } = setup();

    const result = await useCase.execute(command);

    expect(result).toEqual({
      from: WEEK.weekStart,
      to: WEEK.weekEnd,
      totalMinutes: 125,
      count: 4,
    });
    expect(repository.calls[0]!.filter).toEqual({
      workspaceId: 'ws-9',
      from: WEEK.weekStart,
      to: WEEK.weekEnd,
      goalIds: null,
      excludeId: null,
    });
  });

  it.each([
    ['to alone', { from: null, to: '2026-02-01' }],
    ['from alone', { from: '2026-01-01', to: null }],
    ['both', { from: '2026-01-01', to: '2026-02-01' }],
  ])('answers the range as given: %s (AC-1)', async (_n, range) => {
    const { useCase, log } = setup();

    const result = await useCase.execute({ ...command, ...range });

    expect(result).toMatchObject(range);
    expect(log).not.toContain('currentWeek');
  });

  it('reads the total in the same transaction as the Workspace lookup (AC-1)', async () => {
    const { useCase, repository } = setup();

    await useCase.execute(command);

    expect(repository.calls[0]!.tx).toBeDefined();
    expect(repository.calls).toHaveLength(1);
  });
});

describe('GetContributionTotal Goals and excludeId (US-04-06-api AC-2, AC-4)', () => {
  it('passes the Project Goal IDs narrowed by goalId and the excludeId to the repository (AC-2)', async () => {
    const { useCase, repository } = setup([G1, G2]);

    await useCase.execute({
      ...command,
      projectId: P1,
      goalId: G2,
      excludeId: X1,
    });

    expect(repository.calls[0]!.filter).toMatchObject({
      goalIds: [G2],
      excludeId: X1,
    });
  });

  it('passes excludeId with any range (AC-2)', async () => {
    const { useCase, repository } = setup();

    await useCase.execute({
      ...command,
      from: '2026-01-01',
      to: '2026-02-01',
      excludeId: X1,
    });

    expect(repository.calls[0]!.filter.excludeId).toBe(X1);
  });

  it.each([
    ['the Goal is not in the Project', [G1], P1, G3],
    ['the Project has no Goal', [], P1, null],
  ])(
    'answers 0 and 0 with the applied range and reads nothing when %s (AC-4)',
    async (_n, projectGoalIds, projectId, goalId) => {
      const { useCase, repository } = setup(projectGoalIds);

      const result = await useCase.execute({
        ...command,
        from: '2026-01-01',
        projectId,
        goalId,
      });

      expect(result).toEqual({
        from: '2026-01-01',
        to: null,
        totalMinutes: 0,
        count: 0,
      });
      expect(repository.calls).toEqual([]);
    },
  );

  it('keeps the current week as the range when the Goals are empty (AC-4)', async () => {
    const { useCase, repository } = setup([]);

    const result = await useCase.execute({ ...command, projectId: P1 });

    expect(result).toEqual({
      from: WEEK.weekStart,
      to: WEEK.weekEnd,
      totalMinutes: 0,
      count: 0,
    });
    expect(repository.calls).toEqual([]);
  });

  it('lets a repository failure through (AC-1)', async () => {
    const { useCase, repository } = setup();
    const failure = new Error('db down');
    repository.total = () => Promise.reject(failure);

    await expect(useCase.execute(command)).rejects.toBe(failure);
  });
});
