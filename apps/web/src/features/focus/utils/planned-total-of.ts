/** The sum of the stored Planned percents of a version (C1); the api states no total. */
export function plannedTotalOf(goals: { plannedAttention: number }[]): number {
  return goals.reduce((sum, goal) => sum + goal.plannedAttention, 0);
}
