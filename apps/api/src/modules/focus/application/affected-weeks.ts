import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { Caller, GoalReferences } from '../../goals/contracts/index.js';
import type { WeekCalendar } from '../../weeks/contracts/index.js';
import {
  inactiveGoalIdsOf,
  type InactiveGoalFacts,
} from '../domain/needs-review.js';
import type { PlanningRange } from './planning-range.js';
import type { WeeklyPlanRepository } from './weekly-plan-repository.js';

export type AffectedWeek = { weekStart: string; weekEnd: string };

/** The current or future weeks whose Current Plan holds a Goal that turns inactive. */
export class AffectedWeeks {
  constructor(
    private readonly weeks: WeekCalendar,
    _goals: GoalReferences,
    private readonly plans: WeeklyPlanRepository,
    private readonly range: PlanningRange,
  ) {}

  /**
   * `goals` are the facts after the action;
   * a week is named when the Needs Review rule finds one.
   */
  async weeksOf(
    input: { caller: Caller; goals: InactiveGoalFacts[] },
    tx: TransactionContext,
  ): Promise<{
    weeks: AffectedWeek[];
    planWeekStarts: string[];
    currentWeekStart: string;
  }> {
    const { caller, goals } = input;
    const { workspaceId } = caller;
    const { weekStart: currentWeekStart } = await this.weeks.currentWeek(
      workspaceId,
      tx,
    );
    if (goals.length === 0) {
      return { weeks: [], planWeekStarts: [], currentWeekStart };
    }
    const range = this.range.from(currentWeekStart);
    const held = await this.plans.findCurrentContaining(
      {
        workspaceId,
        goalIds: goals.map((goal) => goal.goalId),
        fromWeekStart: range.currentWeekStart,
        toWeekStart: range.lastPlannableWeekStart,
      },
      tx,
    );
    const factsOf = new Map(goals.map((goal) => [goal.goalId, goal]));
    const named: AffectedWeek[] = [];
    for (const { weekStart, goalIds } of held) {
      const weekEnd = this.weeks.weekEndOf(weekStart);
      const heldFacts = goalIds.map((id) => factsOf.get(id)!);
      const needsBounds = heldFacts.some(
        (goal) => goal.completed && goal.latestCompletedAt !== null,
      );
      let week: { start: Date; end: Date } | null = null;
      if (needsBounds) {
        const first = await this.weeks.dayBounds(workspaceId, weekStart, tx);
        const last = await this.weeks.dayBounds(workspaceId, weekEnd, tx);
        week = { start: first.start, end: last.end };
      }
      const inactive = inactiveGoalIdsOf({
        appliesToWeek: true,
        week,
        goals: heldFacts,
      });
      if (inactive.length > 0) named.push({ weekStart, weekEnd });
    }
    return {
      weeks: named,
      planWeekStarts: held.map((row) => row.weekStart),
      currentWeekStart,
    };
  }
}
