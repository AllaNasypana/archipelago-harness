import type { UnitOfWork } from '../../../common/unit-of-work.js';
import {
  deviationOf,
  type AttentionPlannedGoalRead,
  type VersionAttentionRead,
  type WeekAttention,
  type WeekAttentionRead,
} from '../../analytics/contracts/index.js';
import type { WeekStatus } from '../../weeks/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { reflectionStatusOf } from '../domain/reflection-status.js';
import type { PastWeekItem } from './list-past-weeks.js';
import type { ReviewableWeek } from './reviewable-week.js';

export type ReviewVersionRead = Omit<VersionAttentionRead, 'goals'> & {
  goals: (AttentionPlannedGoalRead & { deviation: number | null })[];
};

export type WeekReviewRead = PastWeekItem & {
  attention: Pick<WeekAttentionRead, 'trackedMinutes' | 'goals'> & {
    original: ReviewVersionRead | null;
    current: ReviewVersionRead | null;
  };
};

/** One past week of the caller set against its plan (FR-041); writes nothing. */
export class GetWeekReview {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly reviewableWeek: ReviewableWeek,
    private readonly weekStatus: WeekStatus,
    private readonly attention: WeekAttention,
  ) {}

  execute(query: { userId: string; week: string }): Promise<WeekReviewRead> {
    const { userId, week } = query;
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(userId, tx);
      const reviewed = await this.reviewableWeek.of({ workspaceId, week }, tx);
      // Before the minutes: an answer of `finalized` then always has the final ones.
      const finalized = await this.weekStatus.finalizedAtOf(
        { workspaceId, weekStarts: [week] },
        tx,
      );
      const finalizedAt = finalized.get(week) ?? null;
      const { trackedMinutes, goals, original, current } =
        await this.attention.of(
          { caller: { userId, workspaceId }, week: reviewed },
          tx,
        );
      return {
        ...reviewed,
        status: reflectionStatusOf(finalizedAt),
        finalizedAt,
        attention: {
          trackedMinutes,
          goals,
          original: original && withDeviations(original),
          current: current && withDeviations(current),
        },
      };
    });
  }
}

const withDeviations = (version: VersionAttentionRead): ReviewVersionRead => ({
  ...version,
  goals: version.goals.map((goal) => ({
    ...goal,
    deviation: deviationOf(goal.actual, goal.plannedAttention),
  })),
});
