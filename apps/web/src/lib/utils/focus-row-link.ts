/** Moves the focus to the name link of body row `index`; nothing when the row is missing. */
export function focusRowLink(root: HTMLElement | null, index: number): void {
  root?.querySelectorAll('tbody tr')[index]?.querySelector<HTMLElement>('a')?.focus();
}
