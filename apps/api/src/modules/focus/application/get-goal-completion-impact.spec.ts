import { vi } from 'vitest';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { PassThroughUnitOfWork } from '../../../../test/support/identity-fakes.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import type { AffectedWeeks } from './affected-weeks.js';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import { GetGoalCompletionImpact } from './get-goal-completion-impact.js';

const USER = 'user-1';
const WORKSPACE = 'ws-1';
const caller = { userId: USER, workspaceId: WORKSPACE };
const WEEKS = [
  { weekStart: '2026-03-16', weekEnd: '2026-03-22' },
  { weekStart: '2026-03-30', weekEnd: '2026-04-05' },
];
const GOAL = 'goal-1';
const NOW = new Date('2026-03-18T12:00:00Z');

function setup(
  options: {
    summary?: Partial<{
      archived: boolean;
      completed: boolean;
      projectArchived: boolean;
    }>;
    completions?: Record<string, Date>;
    weeks?: typeof WEEKS;
    planWeekStarts?: string[];
    refusal?: Error;
  } = {},
) {
  const log: string[] = [];
  const txs: TransactionContext[] = [];
  const callerWorkspace = {
    of: vi.fn((_userId: string, tx: TransactionContext) => {
      log.push('caller');
      txs.push(tx);
      return Promise.resolve({ workspaceId: WORKSPACE });
    }),
  };
  const goalReferences = {
    refOf: vi.fn((ref: { goalId: string }, tx: TransactionContext) => {
      log.push('refOf');
      txs.push(tx);
      return options.refusal
        ? Promise.reject(options.refusal)
        : Promise.resolve({ goalId: ref.goalId, projectId: 'project-1' });
    }),
    summariesOf: vi.fn((ref: { goalIds: string[] }, tx: TransactionContext) => {
      log.push('summariesOf');
      txs.push(tx);
      const { archived, completed, projectArchived } = options.summary ?? {};
      return Promise.resolve(
        new Map(
          ref.goalIds.map((id) => [
            id,
            {
              id,
              name: 'Run',
              archived: archived ?? false,
              completed: completed ?? false,
              project: {
                id: 'project-1',
                name: 'Health',
                archived: projectArchived ?? false,
              },
            },
          ]),
        ),
      );
    }),
    latestCompletionsOf: vi.fn(
      (ref: { goalIds: string[] }, tx: TransactionContext) => {
        log.push('latestCompletionsOf');
        txs.push(tx);
        return Promise.resolve(
          new Map(
            Object.entries(options.completions ?? {}).filter(([id]) =>
              ref.goalIds.includes(id),
            ),
          ),
        );
      },
    ),
  };
  const affectedWeeks = {
    weeksOf: vi.fn((input: { goals: unknown[] }, tx: TransactionContext) => {
      log.push('weeksOf');
      txs.push(tx);
      return Promise.resolve({
        weeks: input.goals.length === 0 ? [] : (options.weeks ?? WEEKS),
        planWeekStarts: options.planWeekStarts ?? [],
        currentWeekStart: '2026-03-16',
      });
    }),
  };
  const clock = new FakeClock(NOW);
  const now = vi.spyOn(clock, 'now');
  const useCase = new GetGoalCompletionImpact(
    new PassThroughUnitOfWork(log),
    callerWorkspace as unknown as CallerWorkspace,
    goalReferences as unknown as GoalReferences,
    affectedWeeks as unknown as AffectedWeeks,
    clock,
  );
  return {
    log,
    txs,
    now,
    goalReferences,
    affectedWeeks,
    run: () => useCase.execute({ userId: USER, goalId: GOAL }),
  };
}

const factsOf = (own: object) => ({
  caller,
  goals: [
    {
      goalId: GOAL,
      archived: false,
      projectArchived: false,
      completed: true,
      latestCompletedAt: NOW,
      ...own,
    },
  ],
});

describe('GetGoalCompletionImpact (US-06-21-api AC-3, AC-4, AC-5)', () => {
  it('completes an Active Goal now: the rule gets Completed with the clock read once (AC-3)', async () => {
    const { run, affectedWeeks, now, goalReferences } = setup();

    await run();

    expect(now).toHaveBeenCalledTimes(1);
    expect(goalReferences.latestCompletionsOf).not.toHaveBeenCalled();
    expect(affectedWeeks.weeksOf.mock.calls[0]![0]).toEqual(factsOf({}));
  });

  it('hands the rule the live archive flags of the Goal and its Project (AC-3)', async () => {
    const { run, affectedWeeks } = setup({
      summary: { archived: true, projectArchived: true },
    });

    await run();

    expect(affectedWeeks.weeksOf.mock.calls[0]![0]).toEqual(
      factsOf({ archived: true, projectArchived: true }),
    );
  });

  it('keeps the recorded completion of an already Completed Goal instead of now (AC-3, A1)', async () => {
    const { run, affectedWeeks, goalReferences } = setup({
      summary: { completed: true },
      completions: { [GOAL]: new Date('2026-03-10T09:00:00Z') },
    });

    await run();

    expect(goalReferences.latestCompletionsOf.mock.calls[0]![0]).toEqual({
      goalIds: [GOAL],
      caller,
    });
    expect(affectedWeeks.weeksOf.mock.calls[0]![0]).toEqual(
      factsOf({ latestCompletedAt: new Date('2026-03-10T09:00:00Z') }),
    );
  });

  it('hands the rule null for an already Completed Goal with no recorded completion (AC-3, A1)', async () => {
    const { run, affectedWeeks } = setup({ summary: { completed: true } });

    await run();

    expect(affectedWeeks.weeksOf.mock.calls[0]![0]).toEqual(
      factsOf({ latestCompletedAt: null }),
    );
  });

  it('answers the weeks and true when the plan of the current week holds the Goal (AC-3)', async () => {
    const { run } = setup({
      weeks: [WEEKS[1]!],
      planWeekStarts: ['2026-03-16', '2026-03-30'],
    });

    await expect(run()).resolves.toEqual({
      weeks: [WEEKS[1]],
      staysInCurrentWeek: true,
    });
  });

  it('answers false when only a future plan holds the Goal (AC-3)', async () => {
    const { run } = setup({
      weeks: [WEEKS[1]!],
      planWeekStarts: ['2026-03-30'],
    });

    await expect(run()).resolves.toEqual({
      weeks: [WEEKS[1]],
      staysInCurrentWeek: false,
    });
  });

  it('answers no week and false when no plan holds the Goal (AC-4)', async () => {
    const { run } = setup({ weeks: [], planWeekStarts: [] });

    await expect(run()).resolves.toEqual({
      weeks: [],
      staysInCurrentWeek: false,
    });
  });

  it('resolves the caller Workspace, the Goal, its summary, then the weeks, in one transaction (AC-5)', async () => {
    const { run, log, txs } = setup();

    await run();

    expect(log).toEqual([
      'uow.begin',
      'caller',
      'refOf',
      'summariesOf',
      'weeksOf',
      'uow.commit',
    ]);
    expect(new Set(txs).size).toBe(1);
  });

  it.each([
    ['unknown', new WorkspaceResourceNotFoundError('goal')],
    ['foreign', new WorkspaceAccessDeniedError()],
  ])(
    'lets the contract refusal of an %s Goal through and reads no week (AC-5)',
    async (_name, refusal) => {
      const { run, affectedWeeks } = setup({ refusal });

      await expect(run()).rejects.toBe(refusal);

      expect(affectedWeeks.weeksOf).not.toHaveBeenCalled();
    },
  );
});
