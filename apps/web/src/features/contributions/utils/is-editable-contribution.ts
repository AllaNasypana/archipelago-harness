/**
 * A row can change while its week is open, its Goal is neither archived nor Completed and its
 * Project is not archived (CON-AC-18, CON-AC-26, D-05-16).
 */
export function isEditableContribution({
  weekFinalized,
  goal,
  project,
}: {
  weekFinalized: boolean;
  goal: { archived: boolean; completed: boolean };
  project: { archived: boolean };
}): boolean {
  return !weekFinalized && !goal.archived && !goal.completed && !project.archived;
}
