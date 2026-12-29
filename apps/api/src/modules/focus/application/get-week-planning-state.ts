import type { UnitOfWork } from '../../../common/unit-of-work.js';
import {
  FIRST_WEEK_START,
  LAST_WEEK_START,
  type WeekCalendar,
  type WeekKind,
  type WeekStatus,
} from '../../weeks/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { isPlannable, withinReadableWeeks } from '../domain/planning-range.js';
import type { PlanningRange } from './planning-range.js';

export interface WeekPlanningState {
  weekStart: string;
  weekEnd: string;
  timeZone: string;
  kind: WeekKind;
  finalized: boolean;
  reviewable: boolean;
  plannable: boolean;
  currentWeekStart: string;
  lastPlannableWeekStart: string;
  previousWeekStart: string | null;
  nextWeekStart: string | null;
  lastPlannableWeekEnd: string;
}

/** The planning state of a week of the caller's Workspace: read-only, no week row is created. */
export class GetWeekPlanningState {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly weekCalendar: WeekCalendar,
    private readonly weekStatus: WeekStatus,
    private readonly planningRange: PlanningRange,
  ) {}

  execute(command: {
    userId: string;
    week: string;
  }): Promise<WeekPlanningState> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const position = await this.weekCalendar.positionOf(
        workspaceId,
        command.week,
        tx,
      );
      const range = this.planningRange.from(position.currentWeekStart);
      const readable = { first: FIRST_WEEK_START, last: LAST_WEEK_START };
      const finalized =
        position.kind === 'past' &&
        (
          await this.weekStatus.finalizedOf(
            { workspaceId, dates: [position.weekStart] },
            tx,
          )
        ).has(position.weekStart);
      return {
        ...position,
        finalized,
        plannable: isPlannable(position.weekStart, range),
        lastPlannableWeekStart: range.lastPlannableWeekStart,
        previousWeekStart: withinReadableWeeks(
          this.weekCalendar.weekAfter(position.weekStart, -1),
          readable,
        ),
        nextWeekStart: withinReadableWeeks(
          this.weekCalendar.weekAfter(position.weekStart, 1),
          readable,
        ),
        lastPlannableWeekEnd: this.weekCalendar.weekEndOf(
          range.lastPlannableWeekStart,
        ),
      };
    });
  }
}
