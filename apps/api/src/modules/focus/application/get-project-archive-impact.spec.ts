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
import { GetProjectArchiveImpact } from './get-project-archive-impact.js';

const USER = 'user-1';
const WORKSPACE = 'ws-1';
const caller = { userId: USER, workspaceId: WORKSPACE };
const WEEKS = [
  { weekStart: '2026-03-16', weekEnd: '2026-03-22' },
  { weekStart: '2026-03-30', weekEnd: '2026-04-05' },
];
const COMPLETED_AT = new Date('2026-03-17T10:00:00Z');
const PROJECT = 'project-1';

function setup(
  options: {
    goals?: { goalId: string; completed: boolean }[];
    completions?: Record<string, Date>;
    weeks?: typeof WEEKS;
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
    unarchivedOfProject: vi.fn((_ref: unknown, tx: TransactionContext) => {
      log.push('unarchivedOfProject');
      txs.push(tx);
      return options.refusal
        ? Promise.reject(options.refusal)
        : Promise.resolve(options.goals ?? []);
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
        planWeekStarts: [],
        currentWeekStart: '2026-03-16',
      });
    }),
  };
  const useCase = new GetProjectArchiveImpact(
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
    run: () => useCase.execute({ userId: USER, projectId: PROJECT }),
  };
}

describe('GetProjectArchiveImpact (US-06-21-api AC-1, AC-4, AC-5)', () => {
  it('counts the Goals not archived yet, also those in no plan, and answers the affected weeks (AC-1)', async () => {
    const { run } = setup({
      goals: [
        { goalId: 'g-1', completed: false },
        { goalId: 'g-2', completed: false },
        { goalId: 'g-3', completed: true },
      ],
      completions: { 'g-3': COMPLETED_AT },
      weeks: [WEEKS[0]!],
    });

    await expect(run()).resolves.toEqual({
      goalCount: 3,
      weeks: [WEEKS[0]],
    });
  });

  it('counts the Goals even when no week is named (AC-1, AC-4)', async () => {
    const { run } = setup({
      goals: [{ goalId: 'g-1', completed: false }],
      weeks: [],
    });

    await expect(run()).resolves.toEqual({ goalCount: 1, weeks: [] });
  });

  it('hands the rule each Goal as not archived, of an archived Project, with its live Completed flag and latest completion (AC-1, D-06-30)', async () => {
    const { run, affectedWeeks, goalReferences } = setup({
      goals: [
        { goalId: 'g-1', completed: false },
        { goalId: 'g-2', completed: true },
        { goalId: 'g-3', completed: true },
      ],
      completions: { 'g-2': COMPLETED_AT },
    });

    await run();

    expect(goalReferences.latestCompletionsOf.mock.calls[0]![0]).toEqual({
      goalIds: ['g-2', 'g-3'],
      caller,
    });
    expect(affectedWeeks.weeksOf).toHaveBeenCalledTimes(1);
    expect(affectedWeeks.weeksOf.mock.calls[0]![0]).toEqual({
      caller,
      goals: [
        {
          goalId: 'g-1',
          archived: false,
          projectArchived: true,
          completed: false,
          latestCompletedAt: null,
        },
        {
          goalId: 'g-2',
          archived: false,
          projectArchived: true,
          completed: true,
          latestCompletedAt: COMPLETED_AT,
        },
        {
          goalId: 'g-3',
          archived: false,
          projectArchived: true,
          completed: true,
          latestCompletedAt: null,
        },
      ],
    });
  });

  it('answers 0 and no week for a Project with no Goal left to archive, an archived Project included (AC-4)', async () => {
    const { run } = setup({ goals: [] });

    await expect(run()).resolves.toEqual({ goalCount: 0, weeks: [] });
  });

  it('resolves the caller Workspace, reads the Goals, then the completions, then the weeks, in one transaction (AC-5)', async () => {
    const { run, log, txs, goalReferences } = setup({
      goals: [{ goalId: 'g-1', completed: true }],
    });

    await run();

    expect(log).toEqual([
      'uow.begin',
      'caller',
      'unarchivedOfProject',
      'latestCompletionsOf',
      'weeksOf',
      'uow.commit',
    ]);
    expect(new Set(txs).size).toBe(1);
    expect(goalReferences.unarchivedOfProject.mock.calls[0]![0]).toEqual({
      projectId: PROJECT,
      caller,
    });
  });

  it.each([
    ['unknown', new WorkspaceResourceNotFoundError('project')],
    ['foreign', new WorkspaceAccessDeniedError()],
  ])(
    'lets the contract refusal of an %s Project through and reads no week (AC-5)',
    async (_name, refusal) => {
      const { run, affectedWeeks } = setup({ refusal });

      await expect(run()).rejects.toBe(refusal);

      expect(affectedWeeks.weeksOf).not.toHaveBeenCalled();
    },
  );
});
