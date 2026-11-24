/** Resolves on the next macrotask, after the browser has handled the current event. */
export function nextMacrotask(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve));
}
