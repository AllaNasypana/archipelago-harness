import type { UnitOfWork } from '../../common/unit-of-work.js';
import type {
  PastWeekItem,
  ReviewableWeek,
  ReviewConfirmation,
  WeekConfirmation,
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
    private readonly weekConfirmation: WeekConfirmation,
  ) {}

  execute(command: {
    userId: string;
    week: string;
    confirmation: ReviewConfirmation;
  }): Promise<PastWeekItem> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      // Before the lock, which creates a missing week row.
      const week = await this.reviewableWeek.of(
        { workspaceId, week: command.week },
        tx,
      );
      const { weekStart, weekEnd, timeZone } = week;
      const ref = { workspaceId, weekStart };
      let finalizedAt = await this.weekFinalization.lock(ref, tx);
      if (finalizedAt === null) {
        // Only under the lock: no writer of the week can then commit before the mark. It also
        // keeps the names and states it compared.
        await this.weekConfirmation.confirm(
          {
            caller: { userId: command.userId, workspaceId },
            week,
            confirmation: command.confirmation,
          },
          tx,
        );
        finalizedAt = await this.weekFinalization.mark(ref, tx);
      }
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
