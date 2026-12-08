/**
 * BR-008, D-04-18: a Deadline that is set or changed is not before today of the Workspace.
 * A Deadline equal to the stored one is kept as is, so a Goal with a past Deadline stays editable.
 */
export function isDeadlineRefused(
  input: { deadline: string | null; stored: string | null },
  today: string,
): boolean {
  const { deadline, stored } = input;
  return deadline !== null && deadline !== stored && deadline < today;
}
