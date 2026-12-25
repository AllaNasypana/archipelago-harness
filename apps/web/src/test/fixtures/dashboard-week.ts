import type { DashboardVersion, DashboardWeek } from '@/lib/api/get-dashboard';
import { attentionGoal, attentionPlannedGoal } from './week-attention';

type PlannedRow = DashboardVersion['goals'][number];

/** A planned Goal of a Dashboard version with its deviation. */
export function dashboardGoal(overrides: Partial<PlannedRow> = {}): PlannedRow {
  return {
    ...attentionPlannedGoal(),
    deviation: 0,
    priority: 'P1',
    progress: 20,
    allTimeMinutes: 500,
    ...overrides,
  };
}

/** Version 1 of 1230 tracked minutes: 738 on two planned Goals (60/40), 492 outside. */
export function dashboardVersion(overrides: Partial<DashboardVersion> = {}): DashboardVersion {
  return {
    version: 1,
    focus: 60,
    focusMinutes: 738,
    unplanned: 40,
    unplannedMinutes: 492,
    insights: [],
    goals: [
      dashboardGoal({ minutes: 492, actual: 40, deviation: -20 }),
      dashboardGoal({
        goalId: 'goal-2',
        name: 'Ship the app',
        project: { name: 'Work', archived: false },
        minutes: 246,
        actual: 20,
        plannedAttention: 40,
        deviation: -20,
        priority: 'P2',
        progress: 45,
        allTimeMinutes: 720,
      }),
    ],
    unplannedGoals: [attentionGoal({ minutes: 492, actual: 40 })],
    ...overrides,
  };
}

/** A version of a week without tracked time: no minutes, no shares, no deviations. */
export function noTimeVersion(overrides: Partial<DashboardVersion> = {}): DashboardVersion {
  return dashboardVersion({
    focus: null,
    focusMinutes: 0,
    unplanned: null,
    unplannedMinutes: 0,
    goals: dashboardVersion().goals.map((goal) => ({
      ...goal,
      minutes: 0,
      actual: null,
      deviation: null,
    })),
    unplannedGoals: [],
    ...overrides,
  });
}

/**
 * The current week 23-29 November 2026: 1230 tracked minutes, 60% of them on the plan. The
 * Original follows `current` unless it is given, so both are `null` without a plan.
 */
export function dashboardWeek(overrides: Partial<DashboardWeek> = {}): DashboardWeek {
  const current = overrides.current === undefined ? dashboardVersion() : overrides.current;
  return {
    period: 'current',
    weekStart: '2026-11-23',
    weekEnd: '2026-11-29',
    trackedMinutes: 1230,
    finalization: overrides.period === 'previous' ? 'not_finalized' : null,
    original: current,
    current,
    ...overrides,
  };
}
