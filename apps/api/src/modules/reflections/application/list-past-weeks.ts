import type { Page } from '../../../common/page.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { WeekCalendar, WeekStatus } from '../../weeks/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import {
  reflectionStatusOf,
  type ReflectionStatus,
} from '../domain/reflection-status.js';
import { formatPastWeekCursor } from './past-week-cursor.js';

export interface PastWeekItem {
  weekStart: string;
  weekEnd: string;
  timeZone: string;
  status: ReflectionStatus;
  finalizedAt: Date | null;
}

export type PastWeekPage = Page<PastWeekItem> & { firstWeekEnd: string };

/** The past weeks of the caller, newest first, each pending or finalized (FR-040). */
export class ListPastWeeks {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly calendar: WeekCalendar,
    private readonly weekStatus: WeekStatus,
  ) {}

  execute(query: {
    userId: string;
    limit: number;
    before: string | null;
  }): Promise<PastWeekPage> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(query.userId, tx);
      const { weeks, firstWeekEnd } = await this.calendar.pastWeeks(
        workspaceId,
        { before: query.before, take: query.limit + 1 },
        tx,
      );
      const kept = weeks.slice(0, query.limit);
      const finalizedAt = await this.weekStatus.finalizedAtOf(
        { workspaceId, weekStarts: kept.map((week) => week.weekStart) },
        tx,
      );
      const items = kept.map((week) => {
        const at = finalizedAt.get(week.weekStart) ?? null;
        return { ...week, status: reflectionStatusOf(at), finalizedAt: at };
      });
      const nextCursor =
        weeks.length > query.limit
          ? formatPastWeekCursor(kept[kept.length - 1]!.weekStart)
          : null;
      return { items, nextCursor, firstWeekEnd };
    });
  }
}
