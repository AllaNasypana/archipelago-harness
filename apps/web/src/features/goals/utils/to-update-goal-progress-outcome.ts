import { UPDATE_PROGRESS_FIELDS } from '../constants';
import type { UpdateGoalProgressOutcome, UpdateProgressFieldErrors } from '../types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCodes(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((code) => typeof code === 'string');
}

function fieldErrorsOf(body: Record<string, unknown>): UpdateProgressFieldErrors | null {
  const { fieldErrors } = body;
  if (!isRecord(fieldErrors)) return null;
  const result: UpdateProgressFieldErrors = {};
  for (const field of UPDATE_PROGRESS_FIELDS) {
    const codes = fieldErrors[field];
    if (isCodes(codes)) result[field] = codes;
  }
  return Object.keys(result).length > 0 ? result : null;
}

/** Maps a BFF failure answer by its `code`, never by status (ADR-008). */
export function toUpdateGoalProgressOutcome(body: unknown): UpdateGoalProgressOutcome {
  if (!isRecord(body) || body.code !== 'validation_failed') return { kind: 'unexpected' };
  const fieldErrors = fieldErrorsOf(body);
  return fieldErrors ? { kind: 'field_errors', fieldErrors } : { kind: 'unexpected' };
}
