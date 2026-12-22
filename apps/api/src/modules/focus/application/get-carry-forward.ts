import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { WeekCalendar } from '../../weeks/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { isPlannable } from '../domain/planning-range.js';
import type { PlanningRange } from './planning-range.js';
import type {
  WeeklyPlanAssembler,
  WeeklyPlanRead,
} from './weekly-plan-assembler.js';
import type { WeeklyPlanRepository } from './weekly-plan-repository.js';

/**
 * The Current plan of the week before an unplanned, plannable week, or none (BR-021, BR-020 D40,
 * D-06-19); writes nothing, takes no lock.
 */
export class GetCarryForward {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly weekCalendar: WeekCalendar,
    private readonly planningRange: PlanningRange,
    private readonly plans: WeeklyPlanRepository,
    private readonly assembler: WeeklyPlanAssembler,
  ) {}

  execute(command: { userId: string; week: string }): Promise<WeeklyPlanRead> {
    const { userId, week } = command;
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(userId, tx);
      const position = await this.weekCalendar.positionOf(
        workspaceId,
        week,
        tx,
      );
      const range = this.planningRange.from(position.currentWeekStart);
      const source = this.weekCalendar.weekAfter(week, -1);
      const stored =
        isPlannable(week, range) &&
        (await this.plans.findCurrent({ workspaceId, weekStart: week }, tx)) ===
          null
          ? await this.plans.findCurrent({ workspaceId, weekStart: source }, tx)
          : null;
      return this.assembler.assemble(
        { caller: { userId, workspaceId }, weekStart: source, stored },
        tx,
      );
    });
  }
}
