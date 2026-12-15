type PlanGoalShape = { goalId: string; plannedAttention: number };

/** BR-020 D41: a change of Goals or Planned Attention is a version; a new order alone is not. */
export function planChangeOf(
  current: PlanGoalShape[],
  requested: PlanGoalShape[],
): 'substantive' | 'order_only' | 'unchanged' {
  const attentionOf = new Map(
    current.map(({ goalId, plannedAttention }) => [goalId, plannedAttention]),
  );
  const sameGoals =
    current.length === requested.length &&
    requested.every(
      ({ goalId, plannedAttention }) =>
        attentionOf.get(goalId) === plannedAttention,
    );
  if (!sameGoals) return 'substantive';
  const sameOrder = requested.every(
    ({ goalId }, index) => goalId === current[index]?.goalId,
  );
  return sameOrder ? 'unchanged' : 'order_only';
}

/** The requested Goals first, in request order; every other Goal of the plan after them. */
export function positionsAfter(
  planOrder: string[],
  requested: string[],
): string[] {
  const asked = new Set(requested);
  return [...requested, ...planOrder.filter((goalId) => !asked.has(goalId))];
}
