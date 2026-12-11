import type { TransactionContext } from '../../../common/unit-of-work.js';
import { WeekFinalizedError } from '../domain/errors.js';
import { assertMonday } from '../domain/week.js';
import type { WeekRepository } from './week-repository.js';

/** Keeps finalized weeks unchanged (BR-015): the lock every mutation of a week's rows takes (ADR-014). */
export class WeekLock {
  constructor(private readonly repo: WeekRepository) {}

  /**
   * Creates missing week rows and locks them `FOR SHARE` in ascending order inside the caller's
   * transaction, then throws `WeekFinalizedError` for the lowest finalized week. Call it once,
   * before the mutation's own rows.
   */
  async assertOpen(
    workspaceId: string,
    weekStarts: readonly string[],
    tx: TransactionContext,
  ): Promise<void> {
    weekStarts.forEach(assertMonday);
    const sorted = [...new Set(weekStarts)].sort();
    if (sorted.length === 0) return;
    const rows = await this.repo.lockShared(workspaceId, sorted, tx);
    const finalized = rows.find((row) => row.finalized);
    if (finalized) throw new WeekFinalizedError(finalized.weekStart);
  }
}
