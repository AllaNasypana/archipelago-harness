import { vi } from 'vitest';
import { encodeCursor } from '../../../common/cursor.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { PassThroughUnitOfWork } from '../../../../test/support/identity-fakes.js';
import type {
  EligibleGoal,
  GoalReferences,
} from '../../goals/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { ListEligibleGoals } from './list-eligible-goals.js';

const USER = 'user-1';
const WORKSPACE = 'ws-1';
const ID = (n: number) =>
  `1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c${String(n).padStart(2, '0')}`;
const goal = (n: number, name = `Goal ${n}`): EligibleGoal => ({
  goalId: ID(n),
  name,
  priority: 'P2',
  project: { id: 'p-1', name: 'Health', priority: 'P1' },
});

function setup(rows: EligibleGoal[]) {
  const log: string[] = [];
  const txs: TransactionContext[] = [];
  const callerWorkspace = {
    of: vi.fn(() => Promise.resolve({ workspaceId: WORKSPACE })),
  };
  const goalReferences = {
    eligibleForPlan: vi.fn((_ref: unknown, tx: TransactionContext) => {
      txs.push(tx);
      return Promise.resolve(rows);
    }),
  };
  const useCase = new ListEligibleGoals(
    new PassThroughUnitOfWork(log),
    callerWorkspace as unknown as CallerWorkspace,
    goalReferences as unknown as GoalReferences,
  );
  return { useCase, goalReferences, callerWorkspace, txs };
}

describe('ListEligibleGoals (US-06-03-api AC-4)', () => {
  it('asks for limit + 1 rows of the caller Workspace with the decoded cursor, in one transaction (AC-4, ADR-013)', async () => {
    const { useCase, goalReferences, txs } = setup([]);
    const after = { priority: 'P1' as const, name: 'Aaa', id: ID(9) };

    await useCase.execute({ userId: USER, limit: 5, after });

    expect(goalReferences.eligibleForPlan).toHaveBeenCalledTimes(1);
    expect(goalReferences.eligibleForPlan.mock.calls[0]![0]).toEqual({
      caller: { userId: USER, workspaceId: WORKSPACE },
      take: 6,
      after,
    });
    expect(new Set(txs).size).toBe(1);
  });

  it('keeps `limit` items and points nextCursor at the last kept one when a row follows (AC-4)', async () => {
    const { useCase } = setup([goal(1), goal(2), goal(3)]);

    const page = await useCase.execute({ userId: USER, limit: 2, after: null });

    expect(page.items).toEqual([goal(1), goal(2)]);
    expect(page.nextCursor).toBe(encodeCursor([2, 'Goal 2', ID(2)]));
  });

  it('answers a null nextCursor when no row follows (AC-4)', async () => {
    const { useCase } = setup([goal(1), goal(2)]);

    const page = await useCase.execute({ userId: USER, limit: 2, after: null });

    expect(page).toEqual({ items: [goal(1), goal(2)], nextCursor: null });
  });

  it('answers an empty page for no eligible Goal (AC-4)', async () => {
    const { useCase } = setup([]);

    await expect(
      useCase.execute({ userId: USER, limit: 100, after: null }),
    ).resolves.toEqual({ items: [], nextCursor: null });
  });
});
