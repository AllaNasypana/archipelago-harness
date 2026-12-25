import type { TransactionContext } from '../../../common/unit-of-work.js';

/** Week rows of `weeks`; input of `lockShared` is sorted and unique, output keeps its order. */
export abstract class WeekRepository {
  abstract lockShared(
    workspaceId: string,
    weekStarts: string[],
    tx: TransactionContext,
  ): Promise<{ weekStart: string; finalized: boolean }[]>;

  /** Unlocked, creates no row: each of `weekStarts` with `finalized_at` set, and that time. */
  abstract finalizedAmong(
    workspaceId: string,
    weekStarts: string[],
    tx: TransactionContext,
  ): Promise<{ weekStart: string; finalizedAt: Date }[]>;
}
