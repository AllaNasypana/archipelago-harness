/**
 * Replaces the current history entry with a state Next.js treats as its own but without its tree:
 * a traversal back to it reloads the page, so it shows the saved record, not a hidden form
 * (D-06-35). `router.replace` before `router.push` would be dropped by the push.
 */
export function markEntryForReload(href: string): void {
  window.history.replaceState({ _N: true }, '', href);
}
