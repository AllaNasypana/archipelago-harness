import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { GoalRef } from '../../goals/contracts/index.js';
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
  readonly created: { input: NewContribution; tx: TransactionContext }[] = [];

  constructor(private readonly log: CallLog) {
    super();
  }

  create(
    input: NewContribution,
    tx: TransactionContext,
  ): Promise<StoredContribution> {
    this.log.push('create');
    this.created.push({ input, tx });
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
    useCase: new CreateContribution(
      new PassThroughUnitOfWork(log),
      new CallerWorkspace(workspaces),
      gate,
      repository,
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

    const view = await useCase.execute(command);

    expect(view).toEqual({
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
