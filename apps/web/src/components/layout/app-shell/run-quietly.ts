/** Runs `task` and swallows its failure: for work whose result the caller can do without. */
export async function runQuietly(task: () => Promise<void> | void): Promise<void> {
  try {
    await task();
  } catch {
    // Deliberately ignored.
  }
}
