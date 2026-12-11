import type { TransactionContext } from '../../../common/unit-of-work.js';

/** Week rows of `weeks`; input of `lockShared` is sorted and unique, output keeps its order. */
export abstract class WeekRepository {
  abstract lockShared(
    workspaceId: string,
    weekStarts: string[],
    tx: TransactionContext,
  ): Promise<{ weekStart: string; finalized: boolean }[]>;

  /** Unlocked, creates no row: the given `weekStarts` whose week has `finalized_at` set. */
  abstract finalizedAmong(
    workspaceId: string,
    weekStarts: string[],
    tx: TransactionContext,
  ): Promise<string[]>;
}
