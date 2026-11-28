/** Focuses `origin` while it is still focusable, else the page title. */
export function restoreFocus(origin: HTMLElement | null): void {
  if (origin && origin !== document.body && origin.isConnected && !origin.matches(':disabled')) {
    origin.focus();
    if (document.activeElement === origin) return;
  }
  document.querySelector<HTMLElement>('main h1')?.focus();
}
