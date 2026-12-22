import type { Priority } from '../../../common/priority.js';

const PRIORITY_WEIGHT: Record<Priority, number> = { P1: 3, P2: 2, P3: 1 };
const PROJECT_SHARE = 4;
const GOAL_SHARE = 6;

/**
 * BR-023 Expected Attention of the chosen Goals, in input order: weight is 40% the Project and
 * 60% the Goal priority (weights ×10, exact integers), whole percents summing to 100 by the
 * largest remainder; an equal remainder goes to the earlier Goal.
 */
export function expectedAttentionOf(
  goals: { projectPriority: Priority; goalPriority: Priority }[],
): number[] {
  const weights = goals.map(
    ({ projectPriority, goalPriority }) =>
      PROJECT_SHARE * PRIORITY_WEIGHT[projectPriority] +
      GOAL_SHARE * PRIORITY_WEIGHT[goalPriority],
  );
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const percents = weights.map((weight) => Math.floor((100 * weight) / total));
  const missing = 100 - percents.reduce((sum, percent) => sum + percent, 0);
  const byRemainder = weights
    .map((weight, index) => ({ index, remainder: (100 * weight) % total }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of byRemainder.slice(0, missing)) percents[index]! += 1;
  return percents;
}
