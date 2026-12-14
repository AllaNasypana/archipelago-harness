import type { LockReason } from '../types';
import { contributionRestriction } from './contribution-restriction';

/** The Completed text names Reopen: used only when Completed is the row's one restriction. */
export function lockReasonOf(row: Parameters<typeof contributionRestriction>[0]): LockReason {
  return contributionRestriction(row) === 'goal-completed' ? 'goal_completed' : 'other';
}
