import type { AutosaveStatus, FinalizeOutcome, FinalizeRowState, PastWeek } from '../types';

/** The state of the Finalize row; the first match wins. */
export function finalizeRowStateOf({
  reviewStatus,
  isConfirmed,
  answersVersion,
  saveState,
  isRetrying,
  outcome,
}: {
  reviewStatus: PastWeek['status'] | null;
  isConfirmed: boolean;
  answersVersion: number | null;
  saveState: AutosaveStatus;
  isRetrying: boolean;
  outcome: FinalizeOutcome['kind'];
}): FinalizeRowState {
  if (isRetrying) return 'retrying';
  if (reviewStatus !== 'pending' || isConfirmed || saveState === 'locked') return 'none';
  if (answersVersion === null) return 'loading';
  if (saveState === 'waiting' || saveState === 'saving') return 'saving';
  if (saveState === 'failed' || saveState === 'conflict') return saveState;
  if (outcome === 'unchecked') return 'unchecked';
  return outcome === 'error' ? 'retry' : 'ready';
}
