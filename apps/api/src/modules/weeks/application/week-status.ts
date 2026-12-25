import type { TransactionContext } from '../../../common/unit-of-work.js';
import { mondayOf } from '../domain/week.js';
import type { WeekRepository } from './week-repository.js';

/**
 * What `contributions` and `reflections` ask of `weeks` to show a week's state (BR-015): reads
 * only, never locks.
 */
export class WeekStatus {
  constructor(private readonly weeks: WeekRepository) {}

  /** The finalized weeks among `weekStarts` with their time of finalization. */
  async finalizedAtOf(
    ref: { workspaceId: string; weekStarts: string[] },
    tx: TransactionContext,
  ): Promise<ReadonlyMap<string, Date>> {
    if (ref.weekStarts.length === 0) return new Map();
    const rows = await this.weeks.finalizedAmong(
      ref.workspaceId,
      ref.weekStarts,
      tx,
    );
    return new Map(rows.map((row) => [row.weekStart, row.finalizedAt]));
  }

  /** The subset of `dates` whose week is finalized; a week without a row is open. */
  async finalizedOf(
    ref: { workspaceId: string; dates: string[] },
    tx: TransactionContext,
  ): Promise<ReadonlySet<string>> {
    const weekStarts = [...new Set(ref.dates.map(mondayOf))];
    const finalized = await this.finalizedAtOf(
      { workspaceId: ref.workspaceId, weekStarts },
      tx,
    );
    return new Set(ref.dates.filter((date) => finalized.has(mondayOf(date))));
  }
}
