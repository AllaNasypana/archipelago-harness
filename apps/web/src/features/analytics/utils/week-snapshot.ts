import 'server-only';
import { createHash } from 'node:crypto';
import type { DashboardVersion, DashboardWeek } from '@/lib/api/get-dashboard';
import { planGoalState } from '@/lib/utils/plan-goal-state';

/** What the page draws of one version, in the order drawn. */
const drawnOf = (version: DashboardVersion | null) =>
  version && [
    version.version,
    version.focus,
    version.focusMinutes,
    version.unplanned,
    version.unplannedMinutes,
    version.insights,
    version.goals.map((goal) => [
      goal.goalId,
      goal.name,
      goal.project.name,
      planGoalState(goal),
      goal.priority,
      goal.progress,
      goal.plannedAttention,
      goal.actual,
      goal.deviation,
      goal.minutes,
      goal.allTimeMinutes,
    ]),
    version.unplannedGoals.map((goal) => [goal.goalId, goal.name, goal.actual, goal.minutes]),
  ];

/**
 * A short value that changes exactly when the figures, names or order shown for the week do. The
 * period and finalization are not figures of the week.
 */
export function weekSnapshot({ trackedMinutes, original, current }: DashboardWeek): string {
  const drawn = [trackedMinutes, drawnOf(original), drawnOf(current)];
  return createHash('sha256').update(JSON.stringify(drawn)).digest('hex');
}
