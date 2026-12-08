import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { weekEndOf } from '../domain/week.js';
import type { WeekCalendar } from './week-calendar.js';

/** BR-018, D-04-17: the week (Monday and Sunday) of a local date; the zone is not exposed, no week row is created. */
export class GetWeekOfDate {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly weekCalendar: WeekCalendar,
  ) {}

  execute(command: {
    userId: string;
    date: string;
  }): Promise<{ weekStart: string; weekEnd: string }> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const { weekStart } = await this.weekCalendar.weekOf(
        workspaceId,
        command.date,
        tx,
      );
      return { weekStart, weekEnd: weekEndOf(weekStart) };
    });
  }
}
