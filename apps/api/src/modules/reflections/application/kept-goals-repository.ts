import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { ReviewedGoal } from './week-review.js';

/** The Goals of a finalized week as its confirmed review showed them (D-08-02). */
export abstract class KeptGoalsRepository {
  abstract insertAll(
    input: { workspaceId: string; weekStart: string; goals: ReviewedGoal[] },
    tx: TransactionContext,
  ): Promise<void>;

  abstract find(
    ref: { workspaceId: string; weekStart: string },
    tx: TransactionContext,
  ): Promise<ReviewedGoal[]>;
}
