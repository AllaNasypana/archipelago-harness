import type { WeekReview } from '@/lib/api/get-week-review';
import type { ComparedGoal, ComparedVersion } from '@/lib/api/version-attention';
import { attentionGoal, attentionPlannedGoal } from './week-attention';

/** A planned Goal of a compared version with its deviation. */
export function comparedGoal(overrides: Partial<ComparedGoal> = {}): ComparedGoal {
  return { ...attentionPlannedGoal(), deviation: 0, ...overrides };
}

const ship = { goalId: 'goal-2', name: 'Ship the app', project: { name: 'Work', archived: false } };

/** Version 1: one Goal planned at 100%; the other Goals are outside the plan. */
export function originalVersion(overrides: Partial<ComparedVersion> = {}): ComparedVersion {
  return {
    version: 1,
    focus: 40,
    focusMinutes: 40,
    unplanned: 60,
    unplannedMinutes: 60,
    goals: [comparedGoal({ plannedAttention: 100, minutes: 40, actual: 40, deviation: -60 })],
    unplannedGoals: [
      attentionGoal({ ...ship, minutes: 40, actual: 40 }),
      attentionGoal({ minutes: 20, actual: 20 }),
    ],
    ...overrides,
  };
}

/** Version 2: two Goals planned 50/50 with 40 minutes each, 20 outside. */
export function currentVersion(overrides: Partial<ComparedVersion> = {}): ComparedVersion {
  return {
    version: 2,
    focus: 80,
    focusMinutes: 80,
    unplanned: 20,
    unplannedMinutes: 20,
    goals: [
      comparedGoal({ plannedAttention: 50, minutes: 40, actual: 40, deviation: -10 }),
      comparedGoal({ ...ship, plannedAttention: 50, minutes: 40, actual: 40, deviation: -10 }),
    ],
    unplannedGoals: [attentionGoal({ minutes: 20, actual: 20 })],
    ...overrides,
  };
}

/** The pending week 16-22 November 2026: 100 tracked minutes, two versions of its plan. */
export function weekReview(overrides: Partial<WeekReview> = {}): WeekReview {
  return {
    weekStart: '2026-11-16',
    weekEnd: '2026-11-22',
    status: 'pending',
    trackedMinutes: 100,
    original: originalVersion(),
    current: currentVersion(),
    ...overrides,
  };
}
