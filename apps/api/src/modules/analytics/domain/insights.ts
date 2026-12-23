import { deviationOf } from './dashboard.js';
import type { VersionFigures } from './week-attention.js';

export type DashboardInsight =
  | { kind: 'missing_activity' }
  | { kind: 'underallocated_plan'; unallocated: number }
  | { kind: 'unplanned_attention'; unplanned: number }
  | {
      kind: 'deviation';
      goalId: string;
      plannedAttention: number;
      actual: number;
      deviation: number;
    };

export const MAX_INSIGHTS = 4;

/**
 * The insights of one version in display order, at most `MAX_INSIGHTS` (FR-037, BR-025, BR-027).
 */
export function insightsOf(
  trackedMinutes: number,
  version: VersionFigures,
): DashboardInsight[] {
  const insights: DashboardInsight[] = [];
  if (trackedMinutes === 0) insights.push({ kind: 'missing_activity' });
  const planned = version.goals.reduce(
    (sum, goal) => sum + goal.plannedAttention,
    0,
  );
  if (planned < 100) {
    insights.push({ kind: 'underallocated_plan', unallocated: 100 - planned });
  }
  if (version.unplannedMinutes > 0) {
    insights.push({
      kind: 'unplanned_attention',
      unplanned: version.unplanned!,
    });
  }
  if (trackedMinutes > 0) {
    insights.push(...deviationsOf(trackedMinutes, version));
  }
  return insights.slice(0, MAX_INSIGHTS);
}

/** The deviations of at least 10 pp, the largest first, equal ones by Goal ID. */
function deviationsOf(
  trackedMinutes: number,
  version: VersionFigures,
): DashboardInsight[] {
  return (
    version.goals
      // The distance in integers: the float shares would break a tie (D55).
      .map((goal) => ({
        goal,
        distance: Math.abs(
          100 * goal.minutes - goal.plannedAttention * trackedMinutes,
        ),
      }))
      .filter(({ distance }) => distance >= 10 * trackedMinutes)
      .sort(
        (a, b) =>
          b.distance - a.distance || (a.goal.goalId < b.goal.goalId ? -1 : 1),
      )
      .map(({ goal: { goalId, plannedAttention, actual } }) => ({
        kind: 'deviation',
        goalId,
        plannedAttention,
        actual: actual!,
        deviation: deviationOf(actual, plannedAttention)!,
      }))
  );
}
