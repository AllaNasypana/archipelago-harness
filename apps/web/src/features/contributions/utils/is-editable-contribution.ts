/** A row can change while its week is open and neither its Goal nor its Project is archived (CON-AC-18, CON-AC-26). */
export function isEditableContribution({
  weekFinalized,
  goal,
  project,
}: {
  weekFinalized: boolean;
  goal: { archived: boolean };
  project: { archived: boolean };
}): boolean {
  return !weekFinalized && !goal.archived && !project.archived;
}
