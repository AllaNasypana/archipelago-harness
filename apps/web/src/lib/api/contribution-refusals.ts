import 'server-only';
import type { ApiFailure } from './types';

export const DATE_REFUSALS = ['date_in_future', 'week_finalized', 'goal_not_active_on_date'];

/** The form's own codes for the fields the api validates with class-validator codes (D-04-22, C4). */
export function withFormCodes(failure: ApiFailure): ApiFailure {
  const { fieldErrors } = failure.error;
  if (failure.status !== 400 || !fieldErrors) return failure;
  return {
    ...failure,
    error: {
      ...failure.error,
      fieldErrors: {
        ...fieldErrors,
        ...(fieldErrors.durationMinutes && { durationMinutes: ['duration_range'] }),
        ...(fieldErrors.goalId && { goalId: ['goal_required'] }),
      },
    },
  };
}

/** A refused Date is reported under `date`. */
export function withDateRefusal(failure: ApiFailure): ApiFailure {
  const { code } = failure.error;
  return DATE_REFUSALS.includes(code)
    ? { ...failure, error: { code, fieldErrors: { date: [code] } } }
    : failure;
}
