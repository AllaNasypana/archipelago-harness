import type { Page } from '../../../common/page.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { WeekCalendar, WeekStatus } from '../../weeks/contracts/index.js';
import {
  assertWorkspaceResource,
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import type { GoalRepository, ProgressEventRow } from './goal-repository.js';
import {
  formatProgressEventCursor,
  type ProgressEventCursor,
} from './progress-event-cursor.js';

export interface ProgressEventItem extends ProgressEventRow {
  weekStart: string;
  timeZone: string;
  finalized: boolean;
}

export type ProgressEventPage = Page<ProgressEventItem> & {
  totalCount: number;
};

/**
 * FR-027, BR-017: one page of a Goal's Progress Events in any Goal state, each with its own week
 * (ADR-013).
 */
export class ListGoalProgressEvents {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly goals: GoalRepository,
    private readonly weekCalendar: WeekCalendar,
    private readonly weekStatus: WeekStatus,
  ) {}

  execute(command: {
    userId: string;
    goalId: string;
    limit: number;
    after: ProgressEventCursor | null;
  }): Promise<ProgressEventPage> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const found = await this.goals.findById(command.goalId, tx);
      assertWorkspaceResource({
        resourceType: 'goal',
        resource: found && {
          id: found.goal.id,
          ownerWorkspaceId: found.workspaceId,
        },
        caller: { userId: command.userId, workspaceId },
      });

      const { rows, totalCount } = await this.goals.progressEventPageOf(
        {
          goalId: command.goalId,
          workspaceId,
          after: command.after,
          take: command.limit + 1,
        },
        tx,
      );
      const kept = rows.slice(0, command.limit);
      const last = kept.at(-1);
      if (!last) return { items: [], nextCursor: null, totalCount };

      const weeks = await this.weekCalendar.weeksOfInstants(
        workspaceId,
        kept.map((row) => row.occurredAt),
        tx,
      );
      const finalized = await this.weekStatus.finalizedOf(
        { workspaceId, dates: [...new Set(weeks.map((w) => w.weekStart))] },
        tx,
      );
      return {
        items: kept.map((row, index) => {
          const { weekStart, timeZone } = weeks[index]!;
          return {
            ...row,
            weekStart,
            timeZone,
            finalized: finalized.has(weekStart),
          };
        }),
        nextCursor:
          rows.length > command.limit ? formatProgressEventCursor(last) : null,
        totalCount,
      };
    });
  }
}
