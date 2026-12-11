import type { TransactionContext } from '../../../common/unit-of-work.js';
import { mondayOf } from '../domain/week.js';
import type { WeekRepository } from './week-repository.js';

/** What `contributions` asks of `weeks` to show a week's state (BR-015): reads only, never locks. */
export class WeekStatus {
  constructor(private readonly weeks: WeekRepository) {}

  /** The subset of `dates` whose week is finalized; a week without a row is open. */
  async finalizedOf(
    ref: { workspaceId: string; dates: string[] },
    tx: TransactionContext,
  ): Promise<ReadonlySet<string>> {
    if (ref.dates.length === 0) return new Set();
    const mondays = [...new Set(ref.dates.map(mondayOf))];
    const finalized = new Set(
      await this.weeks.finalizedAmong(ref.workspaceId, mondays, tx),
    );
    return new Set(ref.dates.filter((date) => finalized.has(mondayOf(date))));
  }
}
