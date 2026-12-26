import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { WeekCalendar } from '../../weeks/contracts/index.js';
import { WeekNotReviewableError } from '../domain/errors.js';

/** A week is reviewable from the first week of use up to the last past week (BR-028, D-08-12). */
export class ReviewableWeek {
  constructor(private readonly calendar: WeekCalendar) {}

  /** `week` is a Monday; throws `WeekNotReviewableError` for any other week. */
  async of(
    ref: { workspaceId: string; week: string },
    tx: TransactionContext,
  ): Promise<{ weekStart: string; weekEnd: string; timeZone: string }> {
    // The latest past week before the next Monday is the asked one only if it is reviewable.
    const { weeks } = await this.calendar.pastWeeks(
      ref.workspaceId,
      { before: this.calendar.weekAfter(ref.week, 1), take: 1 },
      tx,
    );
    const [found] = weeks;
    if (found?.weekStart !== ref.week) throw new WeekNotReviewableError();
    return found;
  }
}
