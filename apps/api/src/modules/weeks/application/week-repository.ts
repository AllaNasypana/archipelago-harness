import type { TransactionContext } from '../../../common/unit-of-work.js';

/** Week rows of `weeks`. */
export abstract class WeekRepository {
  /** `weekStarts` is sorted and unique; the output keeps its order. */
  abstract lockShared(
    workspaceId: string,
    weekStarts: string[],
    tx: TransactionContext,
  ): Promise<{ weekStart: string; finalized: boolean }[]>;

  /** Creates a missing row, locks it `FOR UPDATE` and gives the stored `finalized_at`. */
  abstract lockForFinalization(
    ref: { workspaceId: string; weekStart: string },
    tx: TransactionContext,
  ): Promise<Date | null>;

  /** Sets `finalized_at` of an open row that the caller holds under `lockForFinalization`. */
  abstract markFinalized(
    ref: { workspaceId: string; weekStart: string },
    at: Date,
    tx: TransactionContext,
  ): Promise<void>;

  /** Unlocked, creates no row: each of `weekStarts` with `finalized_at` set, and that time. */
  abstract finalizedAmong(
    workspaceId: string,
    weekStarts: string[],
    tx: TransactionContext,
  ): Promise<{ weekStart: string; finalizedAt: Date }[]>;
}
