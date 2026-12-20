import type { PlanGoal, PlanVersion, WeeklyPlanRead } from '@/lib/api/get-weekly-plan';
import type { PlanHistory, PlanHistoryItem } from '@/lib/api/list-weekly-plan-versions';

/** The texts of the reason lines and of the row label (spec Strings), per locale. */
export const REVIEW_TEXT = {
  en: {
    unallocated: (percent: string) => `${percent} of your attention is not allocated.`,
    inactive:
      'Some goals are no longer active. Edit the plan to remove them, or restore or reopen them.',
    row: 'Needs review',
  },
  uk: {
    unallocated: (percent: string) => `${percent} уваги не розподілено.`,
    inactive:
      'Деякі цілі більше не активні. Відредагуйте план, щоб вилучити їх, або відновіть чи знову відкрийте їх.',
    row: 'Потребує перегляду',
  },
} as const;

/** A Goal of a plan: active, in an active Project. */
export function planGoal(overrides: Partial<PlanGoal> = {}): PlanGoal {
  return {
    goalId: 'goal-1',
    name: 'Read books',
    plannedAttention: 60,
    completed: false,
    archived: false,
    causesNeedsReview: false,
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
    needsReviewReasons: [],
    ...overrides,
  };
}

/** The read of a week with a confirmed plan; pass `plan: null` for a week without one. */
export function weeklyPlan(overrides: Partial<WeeklyPlanRead> = {}): WeeklyPlanRead {
  return { timeZone: 'UTC', plan: planVersion(), ...overrides };
}

/** A version of the history: Original and Current at once, two Goals, 100% allocated. */
export function planHistoryItem(overrides: Partial<PlanHistoryItem> = {}): PlanHistoryItem {
  const { goals, totalPlannedAttention, unallocated, needsReview, needsReviewReasons } =
    planVersion();
  return {
    number: 1,
    confirmedAt: '2026-11-24T08:00:00Z',
    original: true,
    current: true,
    goals,
    totalPlannedAttention,
    unallocated,
    needsReview,
    needsReviewReasons,
    ...overrides,
  };
}

/** The read of a week's versions: one version; pass `items: []` for a week without a plan. */
export function planHistory(overrides: Partial<PlanHistory> = {}): PlanHistory {
  return { timeZone: 'UTC', items: [planHistoryItem()], ...overrides };
}
