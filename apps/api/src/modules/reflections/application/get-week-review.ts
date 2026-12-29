import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { WeekStatus } from '../../weeks/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { reviewFingerprintOf } from './review-fingerprint.js';
import type { ReviewableWeek } from './reviewable-week.js';
import type { WeekReview, WeekReviewRead } from './week-review.js';

export type VersionedWeekReview = WeekReviewRead & { reviewVersion: string };

/** One past week of the caller set against its plan (FR-041); writes nothing. */
export class GetWeekReview {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly reviewableWeek: ReviewableWeek,
    private readonly weekStatus: WeekStatus,
    private readonly weekReview: WeekReview,
  ) {}

  execute(query: {
    userId: string;
    week: string;
  }): Promise<VersionedWeekReview> {
    const { userId, week } = query;
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(userId, tx);
      const pastWeek = await this.reviewableWeek.of({ workspaceId, week }, tx);
      // Before the minutes and progress: `finalized` then always comes with the final ones.
      const finalized = await this.weekStatus.finalizedAtOf(
        { workspaceId, weekStarts: [week] },
        tx,
      );
      const read = await this.weekReview.of(
        {
          caller: { userId, workspaceId },
          week: pastWeek,
          finalizedAt: finalized.get(week) ?? null,
        },
        tx,
      );
      return { ...read, reviewVersion: reviewFingerprintOf(read) };
    });
  }
}
