import { vi } from 'vitest';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import { PassThroughUnitOfWork } from '../../../../test/support/identity-fakes.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import {
  WeekFinalizedError,
  type WeekLock,
} from '../../weeks/contracts/index.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import { StalePlanWriteError } from '../domain/errors.js';
import { ConfirmFirstPlan } from './confirm-first-plan.js';
import type {
  WeeklyPlanAssembler,
  WeeklyPlanRead,
} from './weekly-plan-assembler.js';
import {
  WeeklyPlanRepository,
  type PlanGoal,
  type StoredPlan,
} from './weekly-plan-repository.js';

const NOW = new Date('2026-03-18T12:00:00.123Z');
const WEEK = '2026-03-16';
const USER = 'user-1';
const WORKSPACE = 'ws-1';
const caller = { userId: USER, workspaceId: WORKSPACE };
const goals: PlanGoal[] = [
  { goalId: 'g-c', plannedAttention: 40 },
  { goalId: 'g-a', plannedAttention: 30 },
  { goalId: 'g-b', plannedAttention: 20 },
];
const projectOf = (goalId: string) => `p-${goalId}`;
const READ: WeeklyPlanRead = {
  weekStart: WEEK,
  timeZone: 'UTC',
  plan: {
    version: 1,
    confirmedAt: NOW,
    goals: [],
    totalPlannedAttention: 90,
    unallocated: 10,
    needsReview: true,
  },
};

class FakePlans extends WeeklyPlanRepository {
  readonly created: {
    plan: Parameters<WeeklyPlanRepository['createFirst']>[0];
    tx: TransactionContext;
  }[] = [];
  /** `null` = the week already has a plan. */
  exists = false;

  constructor(private readonly log: string[]) {
    super();
  }

  findCurrent(): Promise<StoredPlan | null> {
    return Promise.reject(new Error('unused'));
  }

  createFirst(
    plan: Parameters<WeeklyPlanRepository['createFirst']>[0],
    tx: TransactionContext,
  ): Promise<StoredPlan | null> {
    this.log.push('createFirst');
    this.created.push({ plan, tx });
    if (this.exists) return Promise.resolve(null);
    return Promise.resolve({
      weekStart: plan.weekStart,
      version: 1,
      confirmedAt: plan.confirmedAt,
      goals: plan.goals,
    });
  }
}

function setup(
  options: {
    refOfFails?: { goalId: string; error: Error };
    assertOpenFails?: unknown;
  } = {},
) {
  const log: string[] = [];
  const txs: TransactionContext[] = [];
  const seen = (name: string, tx: TransactionContext) => {
    log.push(name);
    txs.push(tx);
  };
  const callerWorkspace = {
    of: vi.fn((_userId: string, tx: TransactionContext) => {
      seen('workspace', tx);
      return Promise.resolve({ workspaceId: WORKSPACE });
    }),
  };
  const goalReferences = {
    refOf: vi.fn(
      (ref: { goalId: string; caller: unknown }, tx: TransactionContext) => {
        seen('refOf', tx);
        if (options.refOfFails?.goalId === ref.goalId) {
          return Promise.reject(options.refOfFails.error);
        }
        return Promise.resolve({
          goalId: ref.goalId,
          projectId: projectOf(ref.goalId),
        });
      },
    ),
    lockForPlan: vi.fn((_ref: unknown, tx: TransactionContext) => {
      seen('lockForPlan', tx);
      return Promise.resolve();
    }),
  };
  const weekLock = {
    assertOpen: vi.fn(
      (_workspaceId: string, _weeks: string[], tx: TransactionContext) => {
        seen('assertOpen', tx);
        return options.assertOpenFails
          ? Promise.reject(options.assertOpenFails)
          : Promise.resolve();
      },
    ),
  };
  const assembler = {
    assemble: vi.fn((_input: unknown, tx: TransactionContext) => {
      seen('assemble', tx);
      return Promise.resolve(READ);
    }),
  };
  const plans = new FakePlans(log);
  const clock = new FakeClock(NOW);
  const useCase = new ConfirmFirstPlan(
    new PassThroughUnitOfWork(log),
    callerWorkspace as unknown as CallerWorkspace,
    goalReferences as unknown as GoalReferences,
    weekLock as unknown as WeekLock,
    plans,
    clock,
    assembler as unknown as WeeklyPlanAssembler,
  );
  return {
    useCase,
    log,
    txs,
    callerWorkspace,
    goalReferences,
    weekLock,
    plans,
    clock,
    assembler,
    run: () => useCase.execute({ userId: USER, week: WEEK, goals }),
  };
}

describe('ConfirmFirstPlan (US-06-02-api AC-1, AC-3, AC-4, AC-5)', () => {
  it('runs the steps in lock order inside one transaction (AC-1, C3, ADR-014)', async () => {
    const { run, log } = setup();

    await run();

    expect(log).toEqual([
      'uow.begin',
      'workspace',
      'refOf',
      'refOf',
      'refOf',
      'assertOpen',
      'lockForPlan',
      'createFirst',
      'assemble',
      'uow.commit',
    ]);
  });

  it('passes the one transaction to every call (AC-1)', async () => {
    const { run, txs, plans } = setup();

    await run();

    expect(new Set(txs).size).toBe(1);
    expect(plans.created).toHaveLength(1);
    expect(plans.created[0]!.tx).toBe(txs[0]);
  });

  it('resolves each Goal in request order for the caller Workspace (AC-1, AC-5)', async () => {
    const { run, goalReferences } = setup();

    await run();

    expect(goalReferences.refOf.mock.calls.map((call) => call[0])).toEqual(
      goals.map((goal) => ({ goalId: goal.goalId, caller })),
    );
  });

  it('opens the week for the caller Workspace before any lock of its own (AC-1, BR-029)', async () => {
    const { run, weekLock } = setup();

    await run();

    expect(weekLock.assertOpen).toHaveBeenCalledTimes(1);
    expect(weekLock.assertOpen.mock.calls[0]!.slice(0, 2)).toEqual([
      WORKSPACE,
      [WEEK],
    ]);
  });

  it('locks the references `refOf` answered, in request order, for the caller (AC-1, C3)', async () => {
    const { run, goalReferences } = setup();

    await run();

    expect(goalReferences.lockForPlan).toHaveBeenCalledTimes(1);
    expect(goalReferences.lockForPlan.mock.calls[0]![0]).toEqual({
      goals: goals.map((goal) => ({
        goalId: goal.goalId,
        projectId: projectOf(goal.goalId),
      })),
      caller,
    });
  });

  it('stores the plan of the caller Workspace at the Clock time with the Goals in request order (AC-1)', async () => {
    const { run, plans } = setup();

    await run();

    expect(plans.created[0]!.plan).toEqual({
      workspaceId: WORKSPACE,
      weekStart: WEEK,
      confirmedAt: NOW,
      goals,
    });
  });

  it('takes confirmedAt from the Clock, not from the system time (AC-1, ADR-006)', async () => {
    const { run, plans, clock } = setup();
    clock.set(new Date('2030-01-02T03:04:05.678Z'));

    await run();

    expect(plans.created[0]!.plan.confirmedAt).toEqual(
      new Date('2030-01-02T03:04:05.678Z'),
    );
  });

  it('answers what the assembler read for the stored plan of the week (AC-2, D-06-13)', async () => {
    const { run, assembler, plans, txs } = setup();

    await expect(run()).resolves.toBe(READ);

    expect(assembler.assemble).toHaveBeenCalledTimes(1);
    expect(assembler.assemble.mock.calls[0]![0]).toEqual({
      caller,
      weekStart: WEEK,
      stored: {
        weekStart: WEEK,
        version: 1,
        confirmedAt: NOW,
        goals: plans.created[0]!.plan.goals,
      },
    });
    expect(new Set(txs).size).toBe(1);
  });

  it('assembles in the same transaction after createFirst, so the answer is the stored plan (AC-2)', async () => {
    const { run, log } = setup();

    await run();

    expect(log.indexOf('assemble')).toBe(log.indexOf('createFirst') + 1);
    expect(log.at(-1)).toBe('uow.commit');
  });

  it('throws StalePlanWriteError when the week already has a plan (AC-4)', async () => {
    const { run, plans, log, assembler } = setup();
    plans.exists = true;

    await expect(run()).rejects.toBeInstanceOf(StalePlanWriteError);

    expect(log).not.toContain('uow.commit');
    expect(assembler.assemble).not.toHaveBeenCalled();
  });

  it.each([
    ['an unknown Goal', new WorkspaceResourceNotFoundError('goal')],
    ['a foreign Goal', new WorkspaceAccessDeniedError()],
  ])(
    'stops at the first failing refOf for %s: nothing is locked or written (AC-5)',
    async (_name, error) => {
      const { run, log, goalReferences, plans } = setup({
        refOfFails: { goalId: 'g-a', error },
      });

      await expect(run()).rejects.toBe(error);

      expect(goalReferences.refOf).toHaveBeenCalledTimes(2);
      expect(log).not.toContain('assertOpen');
      expect(log).not.toContain('lockForPlan');
      expect(plans.created).toEqual([]);
    },
  );

  it('rethrows WeekFinalizedError unchanged before locking Goals or writing (BR-029)', async () => {
    const error = new WeekFinalizedError(WEEK);
    const { run, log, plans } = setup({ assertOpenFails: error });

    await expect(run()).rejects.toBe(error);

    expect(log).not.toContain('lockForPlan');
    expect(plans.created).toEqual([]);
  });
});
