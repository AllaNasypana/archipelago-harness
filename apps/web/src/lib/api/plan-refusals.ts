import 'server-only';
import { unexpectedFailure } from './errors';
import type { ApiFailure } from './types';

/** The `[status, code]` pairs a Confirm or a Save of the weekly plan may answer with. */
export const PLAN_EXPECTED: [number, string][] = [
  [401, 'session_invalid'],
  [401, 'session_expired'],
  [409, 'stale_write'],
  [422, 'week_in_past'],
  [422, 'week_beyond_planning_range'],
  [409, 'week_finalized'],
  [409, 'project_archived'],
  [409, 'goal_archived'],
  [409, 'goal_completed'],
];

export const GOAL_REFUSALS = ['project_archived', 'goal_archived', 'goal_completed'];
const GOAL_KEY = /^goals\.(\d+)\.goalId$/;

/** A Goal refusal keeps `goals.<i>.goalId` of the sent Goals only (D-06-14); else `unexpected`. */
export async function withRefusedGoals(
  failure: ApiFailure,
  response: Response,
  sentCount: number,
): Promise<ApiFailure> {
  const body: unknown = await response.json().catch(() => null);
  const fieldErrors =
    typeof body === 'object' && body !== null
      ? (body as { fieldErrors?: unknown }).fieldErrors
      : null;
  if (typeof fieldErrors !== 'object' || fieldErrors === null) return unexpectedFailure;

  const entries = Object.entries(fieldErrors);
  const usable =
    entries.length > 0 &&
    entries.every(([key, codes]) => {
      const index = GOAL_KEY.exec(key)?.[1];
      return (
        index !== undefined &&
        Number(index) < sentCount &&
        Array.isArray(codes) &&
        codes.length > 0 &&
        codes.every((code) => GOAL_REFUSALS.includes(code))
      );
    });
  return usable
    ? {
        ...failure,
        error: { ...failure.error, fieldErrors: fieldErrors as Record<string, string[]> },
      }
    : unexpectedFailure;
}
