/** The form fields in tab order; the BFF and the form report errors for these only. */
export const CREATE_GOAL_FIELDS = [
  'name',
  'projectId',
  'priority',
  'description',
  'deadline',
] as const;

/** The archive views of the Goals List; the first is the default. */
export const GOAL_VIEWS = ['active', 'archived', 'all'] as const;

/** The Status filter values; "Active" is also a view (design README → EPIC-03 "Filters"). */
export const GOAL_STATUS_FILTERS = ['active', 'completed'] as const;

/** The Priority filter values in the URL (epic §3.1): `1`–`3`, sent to the api as `P1`–`P3`. */
export const GOAL_PRIORITY_FILTERS = ['1', '2', '3'] as const;

/** The Edit form fields in tab order; the BFF and the form report errors for these only. */
export const UPDATE_GOAL_FIELDS = ['name', 'priority', 'description', 'deadline'] as const;

/** The Update Progress fields in tab order; the BFF and the dialog report errors for these only. */
export const UPDATE_PROGRESS_FIELDS = ['progress', 'note'] as const;

/** The largest `version` the api accepts (a PostgreSQL integer). */
export const GOAL_VERSION_MAX = 2147483647;

/** The `id` of the "both archived" banner; the disabled Restore Goal is described by it. */
export const GOAL_BANNER_ID = 'goal-both-archived-banner';

/** The `id` of the Goals section title on Project Details; the Goals table is named by it. */
export const PROJECT_GOALS_TITLE_ID = 'goals-title';

/** Prefix of the Progress History reads; apart from the Goals List key (no refetch on edits). */
export const GOAL_PROGRESS_EVENTS_QUERY_KEY = ['goals', 'progress-events'] as const;

/** Prefix of the Weeks-to-review reads of the Archive and Complete dialogs. */
export const GOAL_IMPACT_QUERY_KEY = ['goal-impact'] as const;

/** The `id` of the Progress History title; its table is named by it. */
export const PROGRESS_HISTORY_TITLE_ID = 'progress-history-title';
