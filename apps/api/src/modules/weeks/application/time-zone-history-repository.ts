import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { TimeZoneEntry } from '../domain/week.js';

export abstract class TimeZoneHistoryRepository {
  abstract insert(
    entry: TimeZoneEntry & { workspaceId: string },
    tx: TransactionContext,
  ): Promise<void>;

  abstract listOf(
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<TimeZoneEntry[]>;
}
