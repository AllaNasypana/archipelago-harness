import type { Clock } from '../../../common/clock.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import type { WeekCalendar, WeekLock } from '../../weeks/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import {
  PlanGoalsNotEligibleError,
  PlanLimitsBrokenError,
  StalePlanWriteError,
  WeekBeyondPlanningRangeError,
  WeekInPastError,
} from '../domain/errors.js';
import { planningRefusalOf } from '../domain/planning-range.js';
import { planLimitsRefusalOf } from '../domain/weekly-plan.js';
import type { PlanningRange } from './planning-range.js';
import type {
  WeeklyPlanAssembler,
  WeeklyPlanRead,
} from './weekly-plan-assembler.js';
import type {
  PlanGoal,
  WeeklyPlanRepository,
} from './weekly-plan-repository.js';

/** The first plan of a week (BR-019, BR-020, D41): ADR-014 lock order, one transaction. */
export class ConfirmFirstPlan {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly goalReferences: GoalReferences,
    private readonly weekLock: WeekLock,
    private readonly plans: WeeklyPlanRepository,
    private readonly clock: Clock,
    private readonly assembler: WeeklyPlanAssembler,
    private readonly weekCalendar: WeekCalendar,
    private readonly planningRange: PlanningRange,
  ) {}

  async execute(command: {
    userId: string;
    week: string;
    goals: PlanGoal[];
  }): Promise<WeeklyPlanRead> {
    const { userId, week, goals } = command;
    const reason = planLimitsRefusalOf(
      goals.map((goal) => goal.plannedAttention),
    );
    if (reason) throw new PlanLimitsBrokenError(reason);
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(userId, tx);
      const caller = { userId, workspaceId };
      const refs = [];
      for (const { goalId } of goals) {
        refs.push(await this.goalReferences.refOf({ goalId, caller }, tx));
      }
      const { currentWeekStart } = await this.weekCalendar.positionOf(
        workspaceId,
        week,
        tx,
      );
      const refusal = planningRefusalOf(
        week,
        this.planningRange.from(currentWeekStart),
      );
      if (refusal === 'week_in_past') throw new WeekInPastError();
      if (refusal) throw new WeekBeyondPlanningRangeError();
      await this.weekLock.assertOpen(workspaceId, [week], tx);
      const refused = await this.goalReferences.lockForPlan(
        { goals: refs, caller },
        tx,
      );
      const ineligible = goals.flatMap(({ goalId }, index) => {
        const reason = refused.get(goalId);
        return reason ? [{ index, reason }] : [];
      });
      if (ineligible.length > 0)
        throw new PlanGoalsNotEligibleError(ineligible);
      const stored = await this.plans.createFirst(
        { workspaceId, weekStart: week, confirmedAt: this.clock.now(), goals },
        tx,
      );
      if (!stored) throw new StalePlanWriteError();
      return this.assembler.assemble({ caller, weekStart: week, stored }, tx);
    });
  }
}
