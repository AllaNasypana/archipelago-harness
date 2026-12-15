import { vi } from 'vitest';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { PassThroughUnitOfWork } from '../../../../test/support/identity-fakes.js';
import type {
  GoalPriorities,
  GoalReferences,
} from '../../goals/contracts/index.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import { GetExpectedAttention } from './get-expected-attention.js';

const USER = 'user-1';
const WORKSPACE = 'ws-1';
const caller = { userId: USER, workspaceId: WORKSPACE };
const [A, B, C] = ['goal-a', 'goal-b', 'goal-c'];
const PRIORITIES: Record<string, GoalPriorities> = {
  [A]: { projectPriority: 'P1', goalPriority: 'P1' },
  [B]: { projectPriority: 'P2', goalPriority: 'P3' },
  [C]: { projectPriority: 'P3', goalPriority: 'P2' },
};

function setup(options: { refusals?: Record<string, Error> } = {}) {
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
    refOf: vi.fn(
      (ref: { goalId: string; caller: unknown }, tx: TransactionContext) => {
        log.push(`refOf ${ref.goalId}`);
        txs.push(tx);
        const refusal = options.refusals?.[ref.goalId];
        return refusal
          ? Promise.reject(refusal)
          : Promise.resolve({ goalId: ref.goalId, projectId: 'p' });
      },
    ),
    prioritiesOf: vi.fn(
      (ref: { goalIds: string[] }, tx: TransactionContext) => {
        log.push('prioritiesOf');
        txs.push(tx);
        return Promise.resolve(
          new Map(ref.goalIds.map((id) => [id, PRIORITIES[id]!] as const)),
        );
      },
    ),
  };
  const useCase = new GetExpectedAttention(
    new PassThroughUnitOfWork(log),
    callerWorkspace as unknown as CallerWorkspace,
    goalReferences as unknown as GoalReferences,
  );
  return {
    log,
    txs,
    callerWorkspace,
    goalReferences,
    run: (goalIds: string[]) => useCase.execute({ userId: USER, goalIds }),
  };
}

describe('GetExpectedAttention (US-06-05-api AC-1, AC-5)', () => {
  it('answers each Goal with its Expected Attention in request order (AC-1)', async () => {
    const { run } = setup();

    await expect(run([A, B, C])).resolves.toEqual([
      { goalId: A, expectedAttention: 50 },
      { goalId: B, expectedAttention: 23 },
      { goalId: C, expectedAttention: 27 },
    ]);
  });

  it('keeps the request order, which only moves the leftover percent (AC-1, AC-2)', async () => {
    const { run } = setup();

    await expect(run([C, B, A])).resolves.toEqual([
      { goalId: C, expectedAttention: 27 },
      { goalId: B, expectedAttention: 23 },
      { goalId: A, expectedAttention: 50 },
    ]);
  });

  it('gives one Goal the whole 100 (AC-2)', async () => {
    const { run } = setup();

    await expect(run([B])).resolves.toEqual([
      { goalId: B, expectedAttention: 100 },
    ]);
  });

  it('resolves the Workspace of the caller, then each Goal in order, then the priorities, in one transaction (AC-5)', async () => {
    const { run, log, txs, callerWorkspace, goalReferences } = setup();

    await run([B, A, C]);

    expect(log).toEqual([
      'uow.begin',
      'caller',
      `refOf ${B}`,
      `refOf ${A}`,
      `refOf ${C}`,
      'prioritiesOf',
      'uow.commit',
    ]);
    expect(callerWorkspace.of).toHaveBeenCalledWith(USER, expect.anything());
    expect(goalReferences.refOf.mock.calls.map(([ref]) => ref)).toEqual([
      { goalId: B, caller },
      { goalId: A, caller },
      { goalId: C, caller },
    ]);
    expect(goalReferences.prioritiesOf).toHaveBeenCalledTimes(1);
    expect(goalReferences.prioritiesOf.mock.calls[0]![0]).toEqual({
      goalIds: [B, A, C],
      caller,
    });
    expect(new Set(txs).size).toBe(1);
  });

  it.each([
    ['an unknown Goal', new WorkspaceResourceNotFoundError('goal')],
    ['a Goal of another Workspace', new WorkspaceAccessDeniedError()],
  ])(
    'stops at %s, reads no priority and answers nothing (AC-5)',
    async (_name, refusal) => {
      const { run, log, goalReferences } = setup({
        refusals: { [B]: refusal },
      });

      await expect(run([A, B, C])).rejects.toBe(refusal);

      expect(goalReferences.prioritiesOf).not.toHaveBeenCalled();
      expect(log).not.toContain(`refOf ${C}`);
      expect(log).toEqual(['uow.begin', 'caller', `refOf ${A}`, `refOf ${B}`]);
    },
  );

  it('lets the first refused Goal in request order decide (AC-5)', async () => {
    const notFound = new WorkspaceResourceNotFoundError('goal');
    const denied = new WorkspaceAccessDeniedError();
    const { run } = setup({ refusals: { [A]: denied, [B]: notFound } });

    await expect(run([B, A])).rejects.toBe(notFound);
    await expect(run([A, B])).rejects.toBe(denied);
  });
});
