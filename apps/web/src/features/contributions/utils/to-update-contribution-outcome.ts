import { DATE_REFUSAL_CODES, UPDATE_CONTRIBUTION_FIELDS } from '../constants';
import type { UpdateContributionFieldErrors, UpdateContributionOutcome } from '../types';

const REFUSAL_CODES: readonly string[] = ['validation_failed', ...DATE_REFUSAL_CODES];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCodes(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((code) => typeof code === 'string');
}

function fieldErrorsOf(body: Record<string, unknown>): UpdateContributionFieldErrors | null {
  const { fieldErrors } = body;
  if (!isRecord(fieldErrors)) return null;
  const result: UpdateContributionFieldErrors = {};
  for (const field of UPDATE_CONTRIBUTION_FIELDS) {
    const codes = fieldErrors[field];
    if (isCodes(codes)) result[field] = codes;
  }
  return Object.keys(result).length > 0 ? result : null;
}

const CODE_OUTCOMES = new Map<string, UpdateContributionOutcome>([
  ['stale_write', { kind: 'stale' }],
  ['goal_archived', { kind: 'not_editable' }],
  ['goal_completed', { kind: 'goal_completed' }],
  ['project_archived', { kind: 'not_editable' }],
  ['contribution_not_found', { kind: 'deleted' }],
]);

/** Maps a BFF answer by its `code`, never by status (ADR-008); only field errors are shown under a field. */
export function toUpdateContributionOutcome(body: unknown): UpdateContributionOutcome {
  if (!isRecord(body) || typeof body.code !== 'string') return { kind: 'unexpected' };
  const byCode = CODE_OUTCOMES.get(body.code);
  if (byCode) return byCode;
  if (!REFUSAL_CODES.includes(body.code)) return { kind: 'unexpected' };
  const fieldErrors = fieldErrorsOf(body);
  if (!fieldErrors) return { kind: 'unexpected' };
  return body.code === 'week_finalized'
    ? { kind: 'week_finalized', fieldErrors }
    : { kind: 'field_errors', fieldErrors };
}
