/** Value sets of the Goals list filters. */
export const GOAL_VIEWS = ['active', 'archived', 'all'] as const;
export type GoalArchiveView = (typeof GOAL_VIEWS)[number];

export const GOAL_STATUSES = ['active', 'completed'] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];
