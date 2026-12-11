export type GoalTransitionKind =
  'completed' | 'reopened' | 'archived' | 'restored';

export interface Transition {
  kind: GoalTransitionKind;
  occurredAt: Date;
}

/**
 * BR-014 D23: whether the Goal was Active and not archived for some positive length of
 * `[max(from, createdAt), to)`, replayed from `createdAt` through `transitions` (oldest first).
 */
export function wasEligibleDuring(
  createdAt: Date,
  transitions: readonly Transition[],
  from: Date,
  to: Date,
): boolean {
  const windowStart = Math.max(from.getTime(), createdAt.getTime());
  const windowEnd = to.getTime();
  let completed = false;
  let archived = false;
  let segmentStart = createdAt.getTime();

  const overlaps = (segmentEnd: number): boolean =>
    Math.min(segmentEnd, windowEnd) > Math.max(segmentStart, windowStart);

  for (const { kind, occurredAt } of transitions) {
    const at = occurredAt.getTime();
    if (!completed && !archived && overlaps(at)) return true;
    segmentStart = Math.max(segmentStart, at);
    if (kind === 'completed') completed = true;
    else if (kind === 'reopened') completed = false;
    else if (kind === 'archived') archived = true;
    else archived = false;
  }
  return !completed && !archived && overlaps(Number.POSITIVE_INFINITY);
}
