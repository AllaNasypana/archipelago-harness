import type { AutosaveStatus, FinalizeAttempt, FinalizeOutcome, FinalizeReview } from '../types';

/** What a finalization that did not succeed shows; the first match wins. */
export function finalizeOutcomeOf({
  attempt,
  review,
  answersVersion,
  saveState,
}: {
  attempt: FinalizeAttempt | null;
  review: FinalizeReview | null;
  answersVersion: number | null;
  saveState: AutosaveStatus;
}): FinalizeOutcome {
  if (!attempt || attempt.isPending || review?.status === 'finalized' || saveState === 'locked') {
    return { kind: 'none', banner: null };
  }
  if (!review) return { kind: 'loadError', banner: null };
  const { confirmation, answer, judged, isOffline, isEdited } = attempt;
  const isRefused = answer === 'refused';
  if (!judged) {
    const offlineBanner = isRefused ? 'changedOffline' : 'unchecked';
    return { kind: 'unchecked', banner: isOffline ? offlineBanner : null };
  }
  // The version of the judging read counts before the fields have taken it.
  const isChanged =
    review.reviewVersion !== confirmation.reviewVersion ||
    [answersVersion, judged.answersVersion].some(
      (version) => version !== null && version !== confirmation.answersVersion,
    );
  if (isRefused || (!isEdited && isChanged)) return { kind: 'conflict', banner: 'changed' };
  if (isEdited) return { kind: 'ended', banner: null };
  return { kind: 'error', banner: 'failed' };
}
