import type { WeekFocusMark, WeeklyFocusTab } from './types';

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

/**
 * The most Goals a weekly plan takes in the form (BR-019, WF-AC-04); the api stays authoritative.
 */
export const MAX_PLAN_GOALS = 5;
