import { CREATE_CONTRIBUTION_FIELDS, DATE_REFUSAL_CODES, GOAL_REFUSAL_CODES } from '../constants';
import type { CreateContributionFieldErrors, CreateContributionOutcome } from '../types';

const REFUSAL_CODES: readonly string[] = [
  'validation_failed',
  ...DATE_REFUSAL_CODES,
  ...GOAL_REFUSAL_CODES,
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCodes(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((code) => typeof code === 'string');
}

function fieldErrorsOf(body: Record<string, unknown>): CreateContributionFieldErrors | null {
  const { fieldErrors } = body;
  if (!isRecord(fieldErrors)) return null;
  const result: CreateContributionFieldErrors = {};
  for (const field of CREATE_CONTRIBUTION_FIELDS) {
    const codes = fieldErrors[field];
    if (isCodes(codes)) result[field] = codes;
  }
  return Object.keys(result).length > 0 ? result : null;
}

/** Maps a BFF answer by its `code`, never by status (ADR-008). */
export function toCreateContributionOutcome(body: unknown): CreateContributionOutcome {
  if (!isRecord(body) || typeof body.code !== 'string' || !REFUSAL_CODES.includes(body.code)) {
    return { kind: 'unexpected' };
  }
  const fieldErrors = fieldErrorsOf(body);
  return fieldErrors ? { kind: 'field_errors', fieldErrors } : { kind: 'unexpected' };
}
