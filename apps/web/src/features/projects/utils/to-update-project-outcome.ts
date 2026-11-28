import { CREATE_PROJECT_FIELDS } from '../constants';
import type { CreateProjectFieldErrors, UpdateProjectOutcome } from '../types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCodes(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((code) => typeof code === 'string');
}

function fieldErrorsOf(body: Record<string, unknown>): CreateProjectFieldErrors | null {
  const { fieldErrors } = body;
  if (!isRecord(fieldErrors)) return null;
  const result: CreateProjectFieldErrors = {};
  for (const field of CREATE_PROJECT_FIELDS) {
    const codes = fieldErrors[field];
    if (isCodes(codes)) result[field] = codes;
  }
  return Object.keys(result).length > 0 ? result : null;
}

/** Maps a BFF answer by its `code`, never by status (ADR-008). */
export function toUpdateProjectOutcome(body: unknown): UpdateProjectOutcome {
  if (!isRecord(body)) return { kind: 'unexpected' };
  switch (body.code) {
    case 'validation_failed':
    case 'project_name_taken': {
      const fieldErrors = fieldErrorsOf(body);
      return fieldErrors ? { kind: 'field_errors', fieldErrors } : { kind: 'unexpected' };
    }
    case 'stale_write':
      return { kind: 'stale' };
    case 'project_archived':
      return { kind: 'archived' };
    default:
      return { kind: 'unexpected' };
  }
}
