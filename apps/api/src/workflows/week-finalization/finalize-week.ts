import type { UnitOfWork } from '../../common/unit-of-work.js';
import type {
  PastWeekItem,
  ReviewableWeek,
} from '../../modules/reflections/contracts/index.js';
import type { WeekFinalization } from '../../modules/weeks/contracts/index.js';
import type { CallerWorkspace } from '../../modules/workspaces/contracts/index.js';

/** Closes one past week of the caller for good; a repeat answers the first time (BR-029). */
export class FinalizeWeek {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly reviewableWeek: ReviewableWeek,
    private readonly weekFinalization: WeekFinalization,
  ) {}

  execute(command: { userId: string; week: string }): Promise<PastWeekItem> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      // Before the lock, which creates a missing week row.
      const { weekStart, weekEnd, timeZone } = await this.reviewableWeek.of(
        { workspaceId, week: command.week },
        tx,
      );
      const ref = { workspaceId, weekStart };
      const finalizedAt =
        (await this.weekFinalization.lock(ref, tx)) ??
        (await this.weekFinalization.mark(ref, tx));
      return {
        weekStart,
        weekEnd,
        timeZone,
        status: 'finalized',
        finalizedAt,
      };
    });
  }
}
