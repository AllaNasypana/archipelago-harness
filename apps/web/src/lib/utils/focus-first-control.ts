/** Radix skips links when it picks the first control to focus; this focuses the first link or button instead. */
export function focusFirstControl(event: Event): void {
  event.preventDefault();
  (event.currentTarget as HTMLElement).querySelector<HTMLElement>('a[href], button')?.focus();
}
