import type { WeekGoalDays, WeekGoalProgress, WeekReview } from '@/lib/api/get-week-review';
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

/** A reviewed Goal that rose from 20% to 35% in the week. */
export function goalProgress(overrides: Partial<WeekGoalProgress> = {}): WeekGoalProgress {
  return {
    goalId: 'goal-1',
    name: 'Read books',
    completed: false,
    archived: false,
    project: { name: 'Learning', archived: false },
    start: 20,
    end: 35,
    change: 15,
    ...overrides,
  };
}

/** The progress of the two Goals of the plan: one rise, one fall. */
export function weekProgress(): WeekGoalProgress[] {
  return [goalProgress(), goalProgress({ ...ship, start: 55, end: 45, change: -10 })];
}

/** The seven days from Monday 16 November 2026 with these minutes; a day left out is 0. */
export function weekDays(...minutes: number[]): WeekGoalDays['days'] {
  return [16, 17, 18, 19, 20, 21, 22].map((day, index) => ({
    date: `2026-11-${day}`,
    minutes: minutes[index] ?? 0,
  }));
}

/** A Goal with an hour on Monday. */
export function weekGoalDays(overrides: Partial<WeekGoalDays> = {}): WeekGoalDays {
  return {
    goalId: 'goal-1',
    name: 'Read books',
    completed: false,
    archived: false,
    project: { name: 'Learning', archived: false },
    days: weekDays(60),
    ...overrides,
  };
}

/** The read with the three fields that Finalize Week needs (US-08-09-web). */
export type ReviewFixture = WeekReview & {
  timeZone: string;
  finalizedAt: string | null;
  reviewVersion: string;
};

/** The pending week 16-22 November 2026: 100 tracked minutes, two versions of its plan. */
export function weekReview(overrides: Partial<ReviewFixture> = {}): ReviewFixture {
  return {
    weekStart: '2026-11-16',
    weekEnd: '2026-11-22',
    status: 'pending',
    timeZone: 'Europe/Kyiv',
    finalizedAt: null,
    reviewVersion: 'review-1',
    trackedMinutes: 100,
    original: originalVersion(),
    current: currentVersion(),
    progress: weekProgress(),
    weeklyAttention: [],
    ...overrides,
  };
}
