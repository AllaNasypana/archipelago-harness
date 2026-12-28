import type { AutosaveStatus, FinalizeRowState, PastWeek } from '../types';

/** The state of the Finalize row; the first match wins. */
export function finalizeRowStateOf({
  reviewStatus,
  isConfirmed,
  answersVersion,
  saveState,
}: {
  reviewStatus: PastWeek['status'] | null;
  isConfirmed: boolean;
  answersVersion: number | null;
  saveState: AutosaveStatus;
}): FinalizeRowState {
  if (reviewStatus !== 'pending' || isConfirmed || saveState === 'locked') return 'none';
  if (answersVersion === null) return 'loading';
  if (saveState === 'waiting' || saveState === 'saving') return 'saving';
  if (saveState === 'failed' || saveState === 'conflict') return saveState;
  return 'ready';
}
