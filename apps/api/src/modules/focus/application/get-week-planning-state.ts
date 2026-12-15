import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type {
  WeekCalendar,
  WeekKind,
  WeekStatus,
} from '../../weeks/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { isPlannable } from '../domain/planning-range.js';
import type { PlanningRange } from './planning-range.js';

export interface WeekPlanningState {
  weekStart: string;
  weekEnd: string;
  timeZone: string;
  kind: WeekKind;
  finalized: boolean;
  plannable: boolean;
  currentWeekStart: string;
  lastPlannableWeekStart: string;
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
      };
    });
  }
}
