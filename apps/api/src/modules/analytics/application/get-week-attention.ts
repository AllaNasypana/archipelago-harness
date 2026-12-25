import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { WeekCalendar } from '../../weeks/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import type { WeekAttention, WeekAttentionRead } from './week-attention.js';

/** The attention of one week as one read; writes nothing (D-06-23). */
export class GetWeekAttention {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly calendar: WeekCalendar,
    private readonly attention: WeekAttention,
  ) {}

  execute(command: {
    userId: string;
    week: string;
  }): Promise<WeekAttentionRead> {
    const { userId, week } = command;
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(userId, tx);
      return this.attention.of(
        {
          caller: { userId, workspaceId },
          week: await this.calendar.weekOf(workspaceId, week, tx),
        },
        tx,
      );
    });
  }
}
