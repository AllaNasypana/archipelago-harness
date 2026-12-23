import type { FieldPath } from 'react-hook-form';
import type { ContributionFormInput } from './types';

/** The prefix of every Contributions List query: a mutation invalidates it (ADR-019). */
export const CONTRIBUTION_LIST_QUERY_KEY = ['contributions', 'list'] as const;

export { CONTRIBUTIONS_QUERY_KEY } from '@/lib/utils/contributions-query-key';

/** The prefix of the total reads of the Contributions List; it lies under `CONTRIBUTIONS_QUERY_KEY`, outside `'list'`. */
export const CONTRIBUTION_TOTAL_QUERY_KEY = ['contributions', 'total'] as const;

/** The prefix of the latest-entries reads of Goal Details; under `CONTRIBUTIONS_QUERY_KEY`, outside `'list'` and `'total'`. */
export const CONTRIBUTION_LATEST_QUERY_KEY = ['contributions', 'latest'] as const;

/** The form fields in tab order; the BFF reports field errors for these only. */
export const CREATE_CONTRIBUTION_FIELDS = ['goalId', 'date', 'durationMinutes', 'note'] as const;

/** The fields of the Edit body; the BFF reports field errors for these only. */
export const UPDATE_CONTRIBUTION_FIELDS = ['date', 'durationMinutes', 'note'] as const;

/** The `date` error codes that say the chosen Date can no longer receive a Contribution (C2). */
export const DATE_REFUSAL_CODES = [
  'date_in_future',
  'week_finalized',
  'goal_not_active_on_date',
] as const;

/** The `goalId` error codes that say the chosen Goal can no longer receive a Contribution (C2). */
export const GOAL_REFUSAL_CODES = [
  'project_archived',
  'goal_archived',
  'goal_completed',
  'goal_not_found',
  'forbidden',
] as const;

/** The Duration error belongs to the Hours and Minutes pair, so it has no input of its own. */
export const DURATION_ERROR_KEY = 'durationMinutes' as FieldPath<ContributionFormInput>;

/** The input that takes the focus for a field's error; the Duration error belongs to Hours first. */
export const FIELD_FOCUS_TARGET = {
  goalId: 'goalId',
  date: 'date',
  durationMinutes: 'hours',
  note: 'note',
} as const;

/** The prefix of the day-total reads of the Add and Edit dialogs; under `CONTRIBUTIONS_QUERY_KEY`, outside `'total'`. */
export const CONTRIBUTION_DAY_TOTAL_QUERY_KEY = ['contributions', 'day-total'] as const;

/** The minutes of a day: a day's total above it is warned about (BR-012). */
export const DAY_MINUTES = 1440;

/** The query parameter of `/contributions` that asks the page to arrive with a dialog open. */
export const ADD_CONTRIBUTION_PARAM = 'dialog';
export const ADD_CONTRIBUTION_PARAM_VALUE = 'add';

/** The prefix of the week reads of Edit; outside `CONTRIBUTIONS_QUERY_KEY`, so a save does not invalidate it. */
export const WEEK_OF_QUERY_KEY = ['weeks', 'of'] as const;
