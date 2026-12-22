import type {
  AttentionGoal,
  AttentionPlannedGoal,
  VersionAttention,
  WeekAttention,
} from '@/lib/api/get-week-attention';

/** A Goal outside the plan: active, in an active Project, 20 minutes, 20% of 100 tracked. */
export function attentionGoal(overrides: Partial<AttentionGoal> = {}): AttentionGoal {
  return {
    goalId: 'goal-9',
    name: 'Walk the dog',
    completed: false,
    archived: false,
    project: { name: 'Home', archived: false },
    minutes: 20,
    actual: 20,
    ...overrides,
  };
}

/** A planned Goal: 60% planned, 60 of 100 tracked minutes. */
export function attentionPlannedGoal(
  overrides: Partial<AttentionPlannedGoal> = {},
): AttentionPlannedGoal {
  return {
    goalId: 'goal-1',
    name: 'Read books',
    completed: false,
    archived: false,
    project: { name: 'Learning', archived: false },
    minutes: 60,
    actual: 60,
    plannedAttention: 60,
    ...overrides,
  };
}

/** Version 1 of a week with 100 tracked minutes: two Goals planned 60/40, nothing outside. */
export function versionAttention(overrides: Partial<VersionAttention> = {}): VersionAttention {
  return {
    version: 1,
    unplannedMinutes: 0,
    unplanned: 0,
    goals: [
      attentionPlannedGoal(),
      attentionPlannedGoal({
        goalId: 'goal-2',
        name: 'Ship the app',
        project: { name: 'Work', archived: false },
        minutes: 40,
        actual: 40,
        plannedAttention: 40,
      }),
    ],
    unplannedGoals: [],
    ...overrides,
  };
}

/** The attention read of a week: 100 tracked minutes, Original and Current the same version. */
export function weekAttention(overrides: Partial<WeekAttention> = {}): WeekAttention {
  return {
    trackedMinutes: 100,
    original: versionAttention(),
    current: versionAttention(),
    ...overrides,
  };
}
