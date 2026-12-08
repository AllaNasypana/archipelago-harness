import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { mondayOf, weekEndOf } from '../domain/week.js';
import type { WeekCalendar } from './week-calendar.js';

/** BR-013, BR-018: today of the caller's Workspace and its current week, Monday to Sunday (read only, ADR-011). */
export class GetToday {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly weekCalendar: WeekCalendar,
  ) {}

  execute(command: {
    userId: string;
  }): Promise<{ today: string; weekStart: string; weekEnd: string }> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const today = await this.weekCalendar.today(workspaceId, tx);
      const weekStart = mondayOf(today);
      return { today, weekStart, weekEnd: weekEndOf(weekStart) };
    });
  }
}
