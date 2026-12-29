import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { GoalReferences, GoalRef } from '../../goals/contracts/index.js';
import { CallerWorkspace } from '../../workspaces/contracts/index.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import type { ContributionGate } from './contribution-gate.js';
import {
  ContributionRepository,
  type NewContribution,
  type StoredContribution,
} from './contribution-repository.js';
import { CreateContribution } from './create-contribution.js';

const GOAL_ID = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const REQUEST_ID = '5e6f7a8b-8a6f-4c52-9b1a-2f7f2d0a1c33';

class FakeContributionRepository extends ContributionRepository {
  allTimeMinutesByGoal(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  readonly created: { input: NewContribution; tx: TransactionContext }[] = [];
  readonly lookups: { requestId: string; tx: TransactionContext }[] = [];
  /** What `findByRequestId` answers, call by call; the last entry repeats. */
  lookupAnswers: (StoredContribution | null)[] = [null];
  /** `create` answers `null` (the key was taken meanwhile). */
  takenMeanwhile = false;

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

  list(): Promise<StoredContribution[]> {
    return Promise.reject(new Error('unused'));
  }

  minutesByGoalAndDay(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  total(): Promise<{ totalMinutes: number; count: number }> {
    return Promise.reject(new Error('unused'));
  }

  findByRequestId(
    workspaceId: string,
    requestId: string,
    tx: TransactionContext,
  ): Promise<StoredContribution | null> {
    this.log.push('findByRequestId');
    this.lookups.push({ requestId, tx });
    expect(workspaceId).toBe('ws-9');
    const answer =
      this.lookupAnswers[
        Math.min(this.lookups.length - 1, this.lookupAnswers.length - 1)
      ]!;
    return Promise.resolve(answer);
  }

  create(
    input: NewContribution,
    tx: TransactionContext,
  ): Promise<StoredContribution | null> {
    this.log.push('create');
    this.created.push({ input, tx });
    if (this.takenMeanwhile) return Promise.resolve(null);
    return Promise.resolve({
      id: 'contribution-1',
      goalId: input.goalId,
      date: input.date,
      durationMinutes: input.durationMinutes,
      note: input.note,
      version: 1,
    });
  }
}

const STORED: StoredContribution = {
  id: 'contribution-0',
  goalId: GOAL_ID,
  date: '2026-03-09',
  durationMinutes: 15,
  note: 'First',
  version: 3,
};

function setup(gateFailure?: Error) {
  const log: CallLog = [];
  const gateCalls: { input: unknown; tx: TransactionContext }[] = [];
  const workspaces = {
    findWorkspaceIdOf: () => {
      log.push('findWorkspaceIdOf');
      return Promise.resolve('ws-9');
    },
  } as unknown as WorkspaceRepository;
  const gate = {
    run: async (
      input: unknown,
      write: (goal: GoalRef) => Promise<unknown>,
      tx: TransactionContext,
    ) => {
      log.push('gate');
      gateCalls.push({ input, tx });
      if (gateFailure) throw gateFailure;
      return write({ goalId: GOAL_ID, projectId: PROJECT_ID });
    },
  } as unknown as ContributionGate;
  const repository = new FakeContributionRepository(log);
  const refCalls: { ref: unknown; tx: TransactionContext }[] = [];
  const goalReferences = {
    refOf: (ref: unknown, tx: TransactionContext) => {
      log.push('refOf');
      refCalls.push({ ref, tx });
      return Promise.resolve({ goalId: GOAL_ID, projectId: PROJECT_ID });
    },
  } as unknown as GoalReferences;
  return {
    log,
    refCalls,
    gateCalls,
    repository,
    useCase: new CreateContribution(
      new PassThroughUnitOfWork(log),
      new CallerWorkspace(workspaces),
      gate,
      repository,
      goalReferences,
    ),
  };
}

const command = {
  userId: 'user-1',
  goalId: GOAL_ID,
  date: '2026-03-10',
  durationMinutes: 90,
  note: 'Morning run' as string | null,
  requestId: REQUEST_ID,
};

describe('CreateContribution (US-04-04-api AC-1, AC-2)', () => {
  it('runs one Unit of Work: Workspace first, then the gate, then the insert (AC-1)', async () => {
    const { useCase, log } = setup();

    await useCase.execute(command);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findByRequestId',
      'gate',
      'create',
      'uow.commit',
    ]);
  });

  it('calls the gate for a new Goal with the date as the only week date and the caller (AC-1)', async () => {
    const { useCase, gateCalls } = setup();

    await useCase.execute(command);

    expect(gateCalls[0]!.input).toEqual({
      caller: { userId: 'user-1', workspaceId: 'ws-9' },
      goalId: GOAL_ID,
      date: '2026-03-10',
      weekDates: ['2026-03-10'],
      goalState: 'new',
    });
  });

  it('inserts the Goal of the gate answer, the note as given and the requestId, in the gate transaction (AC-1)', async () => {
    const { useCase, repository, gateCalls } = setup();

    await useCase.execute({ ...command, note: null });

    expect(repository.created).toHaveLength(1);
    expect(repository.created[0]!.input).toEqual({
      workspaceId: 'ws-9',
      goalId: GOAL_ID,
      date: '2026-03-10',
      durationMinutes: 90,
      note: null,
      requestId: REQUEST_ID,
    });
    expect(repository.created[0]!.tx).toBe(gateCalls[0]!.tx);
  });

  it('answers the stored row with the projectId of the Goal reference and no requestId (AC-1)', async () => {
    const { useCase } = setup();

    const { contribution, created } = await useCase.execute(command);

    expect(created).toBe(true);
    expect(contribution).toEqual({
      id: 'contribution-1',
      goalId: GOAL_ID,
      projectId: PROJECT_ID,
      date: '2026-03-10',
      durationMinutes: 90,
      note: 'Morning run',
      version: 1,
    });
  });

  it('lets a gate refusal through unchanged and inserts nothing (AC-4 to AC-6)', async () => {
    const failure = new Error('refused');
    const { useCase, repository } = setup(failure);

    await expect(useCase.execute(command)).rejects.toBe(failure);

    expect(repository.created).toEqual([]);
  });
});

describe('CreateContribution repeat (US-04-16-api AC-1, AC-2, AC-4)', () => {
  it('answers the stored row of a found requestId with created false, without gate or insert (AC-1, AC-4)', async () => {
    const { useCase, repository, gateCalls, log, refCalls } = setup();
    repository.lookupAnswers = [STORED];

    const result = await useCase.execute({
      ...command,
      date: '2026-03-12',
      durationMinutes: 5,
      note: 'Other',
      goalId: 'another-goal',
    });

    expect(result).toEqual({
      created: false,
      contribution: { ...STORED, projectId: PROJECT_ID },
    });
    expect(gateCalls).toEqual([]);
    expect(repository.created).toEqual([]);
    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findByRequestId',
      'refOf',
      'uow.commit',
    ]);
    expect(refCalls[0]!.ref).toEqual({
      goalId: STORED.goalId,
      caller: { userId: 'user-1', workspaceId: 'ws-9' },
    });
    expect(repository.lookups[0]).toMatchObject({ requestId: REQUEST_ID });
    expect(refCalls[0]!.tx).toBe(repository.lookups[0]!.tx);
  });

  it('inserts when the lookup finds nothing: lookup, gate, create in that order (AC-1)', async () => {
    const { useCase, log } = setup();

    const result = await useCase.execute(command);

    expect(result.created).toBe(true);
    expect(log.indexOf('findByRequestId')).toBeLessThan(log.indexOf('gate'));
    expect(log.indexOf('gate')).toBeLessThan(log.indexOf('create'));
    expect(log).not.toContain('refOf');
  });

  it('reloads in the same transaction when create answers null and answers created false (AC-1)', async () => {
    const { useCase, repository, log, gateCalls } = setup();
    repository.takenMeanwhile = true;
    repository.lookupAnswers = [null, STORED];

    const result = await useCase.execute(command);

    expect(result).toEqual({
      created: false,
      contribution: { ...STORED, projectId: PROJECT_ID },
    });
    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findByRequestId',
      'gate',
      'create',
      'findByRequestId',
      'refOf',
      'uow.commit',
    ]);
    expect(repository.lookups[1]!.tx).toBe(gateCalls[0]!.tx);
  });

  it('throws when the reload after a taken key finds nothing: never a silent create (AC-1)', async () => {
    const { useCase, repository } = setup();
    repository.takenMeanwhile = true;
    repository.lookupAnswers = [null];

    await expect(useCase.execute(command)).rejects.toThrow(Error);
    expect(repository.created).toHaveLength(1);
  });

  it('lets a gate refusal of a first request through and inserts nothing (AC-4)', async () => {
    const failure = new Error('refused');
    const { useCase, repository } = setup(failure);

    await expect(useCase.execute(command)).rejects.toBe(failure);

    expect(repository.created).toEqual([]);
  });
});
