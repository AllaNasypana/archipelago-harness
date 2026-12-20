import type { PlanGoal, PlanVersion, WeeklyPlanRead } from '@/lib/api/get-weekly-plan';
import type { PlanHistory, PlanHistoryItem } from '@/lib/api/list-weekly-plan-versions';

/** A Goal of a plan: active, in an active Project. */
export function planGoal(overrides: Partial<PlanGoal> = {}): PlanGoal {
  return {
    goalId: 'goal-1',
    name: 'Read books',
    plannedAttention: 60,
    completed: false,
    archived: false,
    project: { name: 'Learning', archived: false },
    ...overrides,
  };
}

/** The Original Plan: two Goals, 100% allocated. */
export function planVersion(overrides: Partial<PlanVersion> = {}): PlanVersion {
  return {
    version: 1,
    confirmedAt: '2026-11-24T08:00:00Z',
    goals: [planGoal(), planGoal({ goalId: 'goal-2', name: 'Ship the app', plannedAttention: 40 })],
    totalPlannedAttention: 100,
    unallocated: 0,
    needsReview: false,
    ...overrides,
  };
}

/** The read of a week with a confirmed plan; pass `plan: null` for a week without one. */
export function weeklyPlan(overrides: Partial<WeeklyPlanRead> = {}): WeeklyPlanRead {
  return { timeZone: 'UTC', plan: planVersion(), ...overrides };
}

/** A version of the history: Original and Current at once, two Goals, 100% allocated. */
export function planHistoryItem(overrides: Partial<PlanHistoryItem> = {}): PlanHistoryItem {
  const { goals, totalPlannedAttention, unallocated, needsReview } = planVersion();
  return {
    number: 1,
    confirmedAt: '2026-11-24T08:00:00Z',
    original: true,
    current: true,
    goals,
    totalPlannedAttention,
    unallocated,
    needsReview,
    ...overrides,
  };
}

/** The read of a week's versions: one version; pass `items: []` for a week without a plan. */
export function planHistory(overrides: Partial<PlanHistory> = {}): PlanHistory {
  return { timeZone: 'UTC', items: [planHistoryItem()], ...overrides };
}
