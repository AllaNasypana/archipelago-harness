import type { Clock } from '../../../common/clock.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { WeekRepository } from './week-repository.js';

/**
 * Closes a week for good (ADR-014). Only the workflow `week-finalization` calls it, so it is apart
 * from `WeekLock`, which every mutation of a week uses.
 */
export class WeekFinalization {
  constructor(
    private readonly weeks: WeekRepository,
    private readonly clock: Clock,
  ) {}

  /** Creates a missing week row, locks it exclusively and gives its time; `null` while open. */
  lock(
    ref: { workspaceId: string; weekStart: string },
    tx: TransactionContext,
  ): Promise<Date | null> {
    return this.weeks.lockForFinalization(ref, tx);
  }

  /** Only after `lock` gave `null` in `tx`; the time is read here, so under that lock. */
  async mark(
    ref: { workspaceId: string; weekStart: string },
    tx: TransactionContext,
  ): Promise<Date> {
    const at = this.clock.now();
    await this.weeks.markFinalized(ref, at, tx);
    return at;
  }
}
