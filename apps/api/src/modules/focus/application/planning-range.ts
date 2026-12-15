import type { WeekCalendar } from '../../weeks/contracts/index.js';
import {
  PLAN_HORIZON_WEEKS,
  type PlanningRangeValue,
} from '../domain/planning-range.js';

/** The two Mondays that bound planning, from the current Monday (BR-020 D40). */
export class PlanningRange {
  constructor(private readonly weekCalendar: WeekCalendar) {}

  from(currentWeekStart: string): PlanningRangeValue {
    return {
      currentWeekStart,
      lastPlannableWeekStart: this.weekCalendar.weekAfter(
        currentWeekStart,
        PLAN_HORIZON_WEEKS,
      ),
    };
  }
}
