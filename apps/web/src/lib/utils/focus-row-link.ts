/**
 * Moves the focus to the name link of body row `index`, or to its row header when the row has no
 * link (a table whose rows are not links); nothing when the row is missing.
 */
export function focusRowLink(root: HTMLElement | null, index: number): void {
  const row = root?.querySelectorAll('tbody tr')[index];
  const target =
    row?.querySelector<HTMLElement>('a') ?? row?.querySelector<HTMLElement>('th[scope="row"]');
  target?.focus();
}
