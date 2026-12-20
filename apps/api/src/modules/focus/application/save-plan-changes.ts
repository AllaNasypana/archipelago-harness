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
import { planChangeOf, positionsAfter } from '../domain/plan-change.js';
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

/**
 * Saves a confirmed plan again (BR-020 D41, D-06-17): the plan row is locked and its `version`
 * compared before eligibility; Goals already in the Current version stay even when now ineligible.
 */
export class SavePlanChanges {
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
    version: number;
    goals: PlanGoal[];
  }): Promise<WeeklyPlanRead> {
    const { userId, week, version, goals } = command;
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
      const locked = await this.plans.lockForSave(
        { workspaceId, weekStart: week },
        tx,
      );
      if (!locked || locked.version !== version)
        throw new StalePlanWriteError();
      const refused = await this.goalReferences.lockForPlan(
        { goals: refs, caller },
        tx,
      );
      const retained = new Set(locked.current.goals.map((goal) => goal.goalId));
      const ineligible = goals.flatMap(({ goalId }, index) => {
        const reason = refused.get(goalId);
        return reason && !retained.has(goalId) ? [{ index, reason }] : [];
      });
      if (ineligible.length > 0)
        throw new PlanGoalsNotEligibleError(ineligible);
      const change = planChangeOf(locked.current.goals, goals);
      if (change === 'substantive') {
        const added = await this.plans.addVersion(
          {
            workspaceId,
            planId: locked.planId,
            expectedVersion: locked.version,
            confirmedAt: this.clock.now(),
            goals,
          },
          tx,
        );
        if (!added) throw new StalePlanWriteError();
      }
      if (change !== 'unchanged') {
        await this.plans.reorder(
          {
            workspaceId,
            planId: locked.planId,
            order: positionsAfter(
              locked.order,
              goals.map((goal) => goal.goalId),
            ),
          },
          tx,
        );
      }
      const stored = await this.plans.findCurrent(
        { workspaceId, weekStart: week },
        tx,
      );
      if (!stored) throw new Error('focus: saved plan has no Current version');
      return this.assembler.assemble({ caller, weekStart: week, stored }, tx);
    });
  }
}
