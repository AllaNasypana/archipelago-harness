import type { DeleteContributionOutcome } from '../types';

const CODE_OUTCOMES = new Map<string, DeleteContributionOutcome>([
  ['contribution_not_found', { kind: 'deleted' }],
  ['week_finalized', { kind: 'not_deletable' }],
  ['project_archived', { kind: 'not_deletable' }],
  ['goal_archived', { kind: 'not_deletable' }],
  ['goal_completed', { kind: 'goal_completed' }],
  ['stale_write', { kind: 'stale' }],
  ['session_invalid', { kind: 'session_ended' }],
  ['session_expired', { kind: 'session_ended' }],
  ['session_missing', { kind: 'session_ended' }],
]);

/** Maps a BFF answer by its `code`, never by status (ADR-008). */
export function toDeleteContributionOutcome(body: unknown): DeleteContributionOutcome {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { kind: 'unexpected' };
  }
  const { code } = body as Record<string, unknown>;
  return (typeof code === 'string' && CODE_OUTCOMES.get(code)) || { kind: 'unexpected' };
}
