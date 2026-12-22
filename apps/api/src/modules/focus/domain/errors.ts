/** A `version` other than the Current one, or no plan: another write won (ADR-012, D-06-09). */
export class StalePlanWriteError extends Error {}

/** A plan's Goal count or total Planned Attention breaks BR-019 (D-06-34). */
export class PlanLimitsBrokenError extends Error {
  constructor(readonly reason: 'goal_count' | 'total_above_max') {
    super('plan limits broken');
  }
}

/** The week lies before the current one (D-06-14). */
export class WeekInPastError extends Error {}

/** The week lies more than 4 weeks after the current one (BR-020 D40). */
export class WeekBeyondPlanningRangeError extends Error {}

export type GoalIneligibility =
  'project_archived' | 'goal_archived' | 'goal_completed';

/** Goals of a plan that cannot be chosen, by request index, ascending (BR-022, D-06-14). */
export class PlanGoalsNotEligibleError extends Error {
  constructor(readonly goals: { index: number; reason: GoalIneligibility }[]) {
    super('plan goals not eligible');
  }
}
