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
  type DeleteContributionInput,
  type StoredContribution,
  type StoredContributionOwned,
} from './contribution-repository.js';
import { DeleteContribution } from './delete-contribution.js';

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
  readonly deletes: {
    input: DeleteContributionInput;
    tx: TransactionContext;
  }[] = [];
  /** What `findById` answers, call by call; the last entry repeats. */
  loadAnswers: (StoredContributionOwned | null)[] = [STORED];
  /** `delete` removes no row (the id, Workspace or stored date no longer match). */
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

  update(): Promise<StoredContribution | null> {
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

  delete(
    input: DeleteContributionInput,
    tx: TransactionContext,
  ): Promise<boolean> {
    this.log.push('delete');
    this.deletes.push({ input, tx });
    return Promise.resolve(!this.noMatch);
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
    useCase: new DeleteContribution(
      new PassThroughUnitOfWork(log),
      new CallerWorkspace(workspaces),
      gate,
      repository,
    ),
  };
}

const command = { userId: 'user-1', contributionId: CONTRIBUTION_ID };

describe('DeleteContribution (US-04-08-api AC-1)', () => {
  it('runs one Unit of Work: Workspace, load, gate, conditional delete (AC-1)', async () => {
    const { useCase, log } = setup();

    await useCase.execute(command);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findById',
      'gate',
      'delete',
      'uow.commit',
    ]);
  });

  it('answers nothing (AC-1)', async () => {
    const { useCase } = setup();

    await expect(useCase.execute(command)).resolves.toBeUndefined();
  });

  it('calls the gate for an existing Goal with no new date and only the stored week (AC-1, AC-2)', async () => {
    const { useCase, gateCalls } = setup();

    await useCase.execute(command);

    expect(gateCalls[0]!.input).toEqual({
      caller: { userId: 'user-1', workspaceId: 'ws-9' },
      goalId: GOAL_ID,
      date: null,
      weekDates: ['2026-03-09'],
      goalState: 'existing',
    });
  });

  it('deletes by id, Workspace and the stored date, in the gate transaction (AC-1, AC-3)', async () => {
    const { useCase, repository, gateCalls } = setup();

    await useCase.execute(command);

    expect(repository.deletes).toHaveLength(1);
    expect(repository.deletes[0]!.input).toEqual({
      id: CONTRIBUTION_ID,
      workspaceId: 'ws-9',
      expectedDate: '2026-03-09',
    });
    expect(repository.deletes[0]!.tx).toBe(gateCalls[0]!.tx);
    expect(repository.loads[0]!.tx).toBe(gateCalls[0]!.tx);
  });
});

describe('DeleteContribution refusals (US-04-08-api AC-2 to AC-4)', () => {
  it('rejects an unknown id with WorkspaceResourceNotFoundError("contribution") before the gate (AC-3)', async () => {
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
    expect(repository.deletes).toEqual([]);
  });

  it('rejects another Workspace with WorkspaceAccessDeniedError before the gate (AC-4)', async () => {
    const { useCase, repository, log } = setup();
    repository.loadAnswers = [{ ...STORED, workspaceId: 'ws-other' }];

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      WorkspaceAccessDeniedError,
    );

    expect(log).not.toContain('gate');
    expect(repository.deletes).toEqual([]);
  });

  it('lets a gate refusal through unchanged and deletes nothing (AC-2)', async () => {
    const failure = new Error('refused');
    const { useCase, repository } = setup(failure);

    await expect(useCase.execute(command)).rejects.toBe(failure);

    expect(repository.deletes).toEqual([]);
  });

  it('throws StaleContributionWriteError when no row matched and the re-read finds the row (AC-3)', async () => {
    const { useCase, repository, log } = setup();
    repository.noMatch = true;

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      StaleContributionWriteError,
    );

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findById',
      'gate',
      'delete',
      'findById',
    ]);
    expect(repository.loads[1]!.tx).toBe(repository.deletes[0]!.tx);
  });

  it('throws WorkspaceResourceNotFoundError("contribution") when no row matched and the re-read finds none (AC-3)', async () => {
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
