import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { GoalRef } from '../../goals/contracts/index.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import {
  CallerWorkspace,
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import { StaleContributionWriteError } from '../domain/errors.js';
import type { ContributionGate } from './contribution-gate.js';
import {
  ContributionRepository,
  type StoredContribution,
  type StoredContributionOwned,
  type UpdatedContribution,
} from './contribution-repository.js';
import { UpdateContribution } from './update-contribution.js';

const GOAL_ID = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const CONTRIBUTION_ID = '7a8b9c0d-8a6f-4c52-9b1a-2f7f2d0a1c44';

const STORED: StoredContributionOwned = {
  id: CONTRIBUTION_ID,
  goalId: GOAL_ID,
  date: '2026-03-09',
  durationMinutes: 15,
  note: 'First',
  version: 3,
  workspaceId: 'ws-9',
};

class FakeContributionRepository extends ContributionRepository {
  allTimeMinutesByGoal(): Promise<never> {
    return Promise.reject(new Error('unused'));
  }

  readonly loads: { id: string; tx: TransactionContext }[] = [];
  readonly updates: { input: UpdatedContribution; tx: TransactionContext }[] =
    [];
  /** What `findById` answers, call by call; the last entry repeats. */
  loadAnswers: (StoredContributionOwned | null)[] = [STORED];
  /** `update` answers `null` (no row matched the version and stored date). */
  noMatch = false;

  constructor(private readonly log: CallLog) {
    super();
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

  findByRequestId(): Promise<StoredContribution | null> {
    return Promise.reject(new Error('unused'));
  }

  create(): Promise<StoredContribution | null> {
    return Promise.reject(new Error('unused'));
  }

  findById(
    id: string,
    tx: TransactionContext,
  ): Promise<StoredContributionOwned | null> {
    this.log.push('findById');
    this.loads.push({ id, tx });
    return Promise.resolve(
      this.loadAnswers[
        Math.min(this.loads.length - 1, this.loadAnswers.length - 1)
      ]!,
    );
  }

  delete(): Promise<boolean> {
    return Promise.reject(new Error('unused'));
  }

  update(
    input: UpdatedContribution,
    tx: TransactionContext,
  ): Promise<StoredContribution | null> {
    this.log.push('update');
    this.updates.push({ input, tx });
    if (this.noMatch) return Promise.resolve(null);
    return Promise.resolve({
      id: input.id,
      goalId: GOAL_ID,
      date: input.date,
      durationMinutes: input.durationMinutes,
      note: input.note,
      version: input.version + 1,
    });
  }
}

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
  return {
    log,
    gateCalls,
    repository,
    useCase: new UpdateContribution(
      new PassThroughUnitOfWork(log),
      new CallerWorkspace(workspaces),
      gate,
      repository,
    ),
  };
}

const command = {
  userId: 'user-1',
  contributionId: CONTRIBUTION_ID,
  date: '2026-03-10',
  durationMinutes: 90,
  note: 'Morning run' as string | null,
  version: 3,
};

describe('UpdateContribution (US-04-07-api AC-1, AC-2)', () => {
  it('runs one Unit of Work: Workspace, load, gate, conditional write (AC-1)', async () => {
    const { useCase, log } = setup();

    await useCase.execute(command);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findById',
      'gate',
      'update',
      'uow.commit',
    ]);
  });

  it('calls the gate for an existing Goal with the stored goalId and both dates (AC-1, AC-2)', async () => {
    const { useCase, gateCalls } = setup();

    await useCase.execute(command);

    expect(gateCalls[0]!.input).toEqual({
      caller: { userId: 'user-1', workspaceId: 'ws-9' },
      goalId: GOAL_ID,
      date: '2026-03-10',
      weekDates: ['2026-03-09', '2026-03-10'],
      goalState: 'existing',
    });
  });

  it('passes the stored date and the new date even when they are the same day (AC-2)', async () => {
    const { useCase, gateCalls } = setup();

    await useCase.execute({ ...command, date: STORED.date });

    expect(gateCalls[0]!.input).toMatchObject({
      date: '2026-03-09',
      weekDates: ['2026-03-09', '2026-03-09'],
    });
  });

  it('writes with the version, the stored date as expectedDate and no goalId, in the gate transaction (AC-1)', async () => {
    const { useCase, repository, gateCalls } = setup();

    await useCase.execute(command);

    expect(repository.updates).toHaveLength(1);
    expect(repository.updates[0]!.input).toEqual({
      id: CONTRIBUTION_ID,
      workspaceId: 'ws-9',
      version: 3,
      expectedDate: '2026-03-09',
      date: '2026-03-10',
      durationMinutes: 90,
      note: 'Morning run',
    });
    expect(repository.updates[0]!.tx).toBe(gateCalls[0]!.tx);
    expect(repository.loads[0]!.tx).toBe(gateCalls[0]!.tx);
  });

  it('answers the written row with the projectId of the gate Goal and version + 1 (AC-1)', async () => {
    const { useCase } = setup();

    const view = await useCase.execute(command);

    expect(view).toEqual({
      id: CONTRIBUTION_ID,
      goalId: GOAL_ID,
      projectId: PROJECT_ID,
      date: '2026-03-10',
      durationMinutes: 90,
      note: 'Morning run',
      version: 4,
    });
  });

  it('still writes unchanged values (AC-1)', async () => {
    const { useCase, repository } = setup();

    const view = await useCase.execute({
      ...command,
      date: STORED.date,
      durationMinutes: STORED.durationMinutes,
      note: STORED.note,
    });

    expect(repository.updates).toHaveLength(1);
    expect(view.version).toBe(4);
  });

  it('writes a cleared note as null (AC-3)', async () => {
    const { useCase, repository } = setup();

    await useCase.execute({ ...command, note: null });

    expect(repository.updates[0]!.input.note).toBeNull();
  });
});

describe('UpdateContribution refusals (US-04-07-api AC-4, AC-5)', () => {
  it('rejects an unknown id with WorkspaceResourceNotFoundError("contribution") before the gate (AC-5)', async () => {
    const { useCase, repository, log } = setup();
    repository.loadAnswers = [null];

    const error = await useCase
      .execute(command)
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect((error as WorkspaceResourceNotFoundError).resourceType).toBe(
      'contribution',
    );
    expect(log).not.toContain('gate');
    expect(repository.updates).toEqual([]);
  });

  it('rejects another Workspace with WorkspaceAccessDeniedError before the gate (AC-5)', async () => {
    const { useCase, repository, log } = setup();
    repository.loadAnswers = [{ ...STORED, workspaceId: 'ws-other' }];

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      WorkspaceAccessDeniedError,
    );

    expect(log).not.toContain('gate');
    expect(repository.updates).toEqual([]);
  });

  it('lets a gate refusal through unchanged and writes nothing, whatever the version (AC-4, AC-5)', async () => {
    const failure = new Error('refused');
    const { useCase, repository } = setup(failure);

    await expect(useCase.execute({ ...command, version: 99 })).rejects.toBe(
      failure,
    );

    expect(repository.updates).toEqual([]);
  });

  it('throws StaleContributionWriteError when no row matched and the re-read finds the row (AC-4)', async () => {
    const { useCase, repository, log } = setup();
    repository.noMatch = true;

    await expect(
      useCase.execute({ ...command, version: 2 }),
    ).rejects.toBeInstanceOf(StaleContributionWriteError);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findById',
      'gate',
      'update',
      'findById',
    ]);
    expect(repository.loads[1]!.tx).toBe(repository.updates[0]!.tx);
  });

  it('throws WorkspaceResourceNotFoundError("contribution") when no row matched and the re-read finds none (AC-4, AC-5)', async () => {
    const { useCase, repository } = setup();
    repository.noMatch = true;
    repository.loadAnswers = [STORED, null];

    const error = await useCase
      .execute(command)
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect((error as WorkspaceResourceNotFoundError).resourceType).toBe(
      'contribution',
    );
  });
});
