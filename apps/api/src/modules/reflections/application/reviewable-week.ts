import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { PastWeek, WeekCalendar } from '../../weeks/contracts/index.js';
import { WeekNotReviewableError } from '../domain/errors.js';

/** A week is reviewable from the first week of use up to the last past week (BR-028, D-08-12). */
export class ReviewableWeek {
  constructor(private readonly calendar: WeekCalendar) {}

  /** `week` is a Monday; throws `WeekNotReviewableError` for any other week. */
  async of(
    ref: { workspaceId: string; week: string },
    tx: TransactionContext,
  ): Promise<PastWeek> {
    const found = await this.calendar.pastWeek(ref.workspaceId, ref.week, tx);
    if (!found) throw new WeekNotReviewableError();
    return found;
  }
}
