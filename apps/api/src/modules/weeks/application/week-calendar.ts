import type { Clock } from '../../../common/clock.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { todayOf, weekContaining } from '../domain/week.js';
import type { TimeZoneHistoryRepository } from './time-zone-history-repository.js';

/** What other modules ask of `weeks` (ADR-014): both calls run inside the caller's transaction. */
export class WeekCalendar {
  constructor(
    private readonly clock: Clock,
    private readonly history: TimeZoneHistoryRepository,
  ) {}

  /** Writes the Workspace's first entry: the local Monday of `at` in `timeZone`. */
  async startHistory(
    workspaceId: string,
    timeZone: string,
    at: Date,
    tx: TransactionContext,
  ): Promise<void> {
    await this.history.insert(
      {
        workspaceId,
        timeZone,
        effectiveFromWeek: weekContaining(at, timeZone),
      },
      tx,
    );
  }

  /** The current calendar date (`YYYY-MM-DD`) of the Workspace; throws when no entry owns now. */
  async today(workspaceId: string, tx: TransactionContext): Promise<string> {
    const entries = await this.history.listOf(workspaceId, tx);
    return todayOf(entries, this.clock.now());
  }
}
