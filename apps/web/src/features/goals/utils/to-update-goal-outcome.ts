import { UPDATE_GOAL_FIELDS } from '../constants';
import type { UpdateGoalFieldErrors, UpdateGoalOutcome } from '../types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCodes(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((code) => typeof code === 'string');
}

function fieldErrorsOf(body: Record<string, unknown>): UpdateGoalFieldErrors | null {
  const { fieldErrors } = body;
  if (!isRecord(fieldErrors)) return null;
  const result: UpdateGoalFieldErrors = {};
  for (const field of UPDATE_GOAL_FIELDS) {
    const codes = fieldErrors[field];
    if (isCodes(codes)) result[field] = codes;
  }
  return Object.keys(result).length > 0 ? result : null;
}

/** Maps a BFF answer by its `code`, never by status (ADR-008). */
export function toUpdateGoalOutcome(body: unknown): UpdateGoalOutcome {
  if (!isRecord(body)) return { kind: 'unexpected' };
  switch (body.code) {
    case 'validation_failed':
    case 'goal_name_taken':
    case 'goal_deadline_before_today': {
      const fieldErrors = fieldErrorsOf(body);
      return fieldErrors ? { kind: 'field_errors', fieldErrors } : { kind: 'unexpected' };
    }
    case 'stale_write':
      return { kind: 'stale' };
    case 'goal_archived':
      return { kind: 'archived', cause: 'goal' };
    case 'project_archived':
      return { kind: 'archived', cause: 'project' };
    default:
      return { kind: 'unexpected' };
  }
}
