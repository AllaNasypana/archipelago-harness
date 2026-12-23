import type { PlanGoalState } from '@/types/plan-goal-state';
import type { WeekFocusMark, WeekRefusal, WeeklyFocusTab } from './types';

export const WEEKLY_FOCUS_TABS = [
  'plan',
  'comparison',
  'history',
] as const satisfies readonly WeeklyFocusTab[];

/** Every mark a week control or Load error takes; the tab mark is the tabs'. */
export const WEEK_FOCUS_KINDS = [
  'previous',
  'next',
  'range',
  'current',
] as const satisfies readonly WeekFocusMark[];

/** The mark the tabs take. */
export const TAB_FOCUS_KINDS = ['tab'] as const satisfies readonly WeekFocusMark[];

/** The `id` of the section card's heading, which the card is named by. */
export const WEEK_TAB_TITLE_ID = 'week-tab-title';

/** The `id`s of the Version History snapshot region and of its heading. */
export const VERSION_SNAPSHOT_ID = 'version-snapshot';
export const VERSION_SNAPSHOT_TITLE_ID = 'version-snapshot-title';

/**
 * The most Goals a weekly plan takes in the form: at least 1% each of a total ≤ 100 (BR-019, D46);
 * the api stays authoritative.
 */
export const MAX_PLAN_GOALS = 100;

/** The bounds of one Planned value in percent (BR-019); the api stays authoritative. */
export const MIN_PLANNED_ATTENTION = 1;
export const MAX_PLANNED_ATTENTION = 100;

/** The state each `409` Goal refusal code gives its row (AC-4). */
export const GOAL_REFUSAL_STATE = {
  project_archived: 'project-archived',
  goal_archived: 'archived',
  goal_completed: 'completed',
} as const satisfies Record<string, PlanGoalState>;

/** The toast text each refused-week reason shows (AC-5). */
export const WEEK_REFUSAL_TEXT = {
  week_in_past: 'weekInPast',
  week_beyond_planning_range: 'weekBeyondPlanningRange',
  week_finalized: 'weekFinalized',
} as const satisfies Record<WeekRefusal, string>;

/** The query key of the Expected Attention read; the ordered Goal IDs follow it. */
export const EXPECTED_ATTENTION_QUERY_KEY = ['focus', 'expected-attention'] as const;
