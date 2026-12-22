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
import { GetGoalArchiveImpact } from './get-goal-archive-impact.js';

const USER = 'user-1';
const WORKSPACE = 'ws-1';
const caller = { userId: USER, workspaceId: WORKSPACE };
const WEEKS = [
  { weekStart: '2026-03-16', weekEnd: '2026-03-22' },
  { weekStart: '2026-03-30', weekEnd: '2026-04-05' },
];
const COMPLETED_AT = new Date('2026-03-17T10:00:00Z');
const GOAL = 'goal-1';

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
  const useCase = new GetGoalArchiveImpact(
    new PassThroughUnitOfWork(log),
    callerWorkspace as unknown as CallerWorkspace,
    goalReferences as unknown as GoalReferences,
    affectedWeeks as unknown as AffectedWeeks,
  );
  return {
    log,
    txs,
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
      archived: true,
      projectArchived: false,
      completed: false,
      latestCompletedAt: null,
      ...own,
    },
  ],
});

describe('GetGoalArchiveImpact (US-06-21-api AC-2, AC-4, AC-5)', () => {
  it('answers the affected weeks (AC-2)', async () => {
    const { run } = setup();

    await expect(run()).resolves.toEqual({ weeks: WEEKS });
  });

  it('answers no week when no plan holds the Goal (AC-4)', async () => {
    const { run } = setup({ weeks: [] });

    await expect(run()).resolves.toEqual({ weeks: [] });
  });

  it('hands the rule the Goal as archived, with its live flags, and reads no completion for an Active Goal (AC-2)', async () => {
    const { run, affectedWeeks, goalReferences } = setup({
      summary: { projectArchived: true },
    });

    await run();

    expect(goalReferences.latestCompletionsOf).not.toHaveBeenCalled();
    expect(affectedWeeks.weeksOf.mock.calls[0]![0]).toEqual(
      factsOf({ projectArchived: true }),
    );
  });

  it('hands the rule a Completed Goal with its latest completion (AC-2, D-06-31)', async () => {
    const { run, affectedWeeks, goalReferences } = setup({
      summary: { completed: true },
      completions: { [GOAL]: COMPLETED_AT },
    });

    await run();

    expect(goalReferences.latestCompletionsOf.mock.calls[0]![0]).toEqual({
      goalIds: [GOAL],
      caller,
    });
    expect(affectedWeeks.weeksOf.mock.calls[0]![0]).toEqual(
      factsOf({ completed: true, latestCompletedAt: COMPLETED_AT }),
    );
  });

  it('hands the rule a Completed Goal with no recorded completion as null (AC-2)', async () => {
    const { run, affectedWeeks } = setup({ summary: { completed: true } });

    await run();

    expect(affectedWeeks.weeksOf.mock.calls[0]![0]).toEqual(
      factsOf({ completed: true, latestCompletedAt: null }),
    );
  });

  it('asks an already archived Goal the same question: its flag stays archived (AC-4)', async () => {
    const { run, affectedWeeks } = setup({ summary: { archived: true } });

    await run();

    expect(affectedWeeks.weeksOf.mock.calls[0]![0]).toEqual(factsOf({}));
  });

  it('resolves the caller Workspace, the Goal, its summary, its completion, then the weeks, in one transaction (AC-5)', async () => {
    const { run, log, txs, goalReferences } = setup({
      summary: { completed: true },
    });

    await run();

    expect(log).toEqual([
      'uow.begin',
      'caller',
      'refOf',
      'summariesOf',
      'latestCompletionsOf',
      'weeksOf',
      'uow.commit',
    ]);
    expect(new Set(txs).size).toBe(1);
    expect(goalReferences.refOf.mock.calls[0]![0]).toEqual({
      goalId: GOAL,
      caller,
    });
    expect(goalReferences.summariesOf.mock.calls[0]![0]).toEqual({
      goalIds: [GOAL],
      caller,
    });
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
