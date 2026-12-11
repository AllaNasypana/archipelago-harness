/** Asks the browser to confirm closing or reloading the tab. Returns the remover. */
export function attachUnloadConfirm(): () => void {
  const confirmUnload = (event: BeforeUnloadEvent) => event.preventDefault();

  window.addEventListener('beforeunload', confirmUnload);
  return () => window.removeEventListener('beforeunload', confirmUnload);
}

/** Reports browser Back (`popstate`). Returns the remover. */
export function attachBackListener(onBack: () => void): () => void {
  window.addEventListener('popstate', onBack);
  return () => window.removeEventListener('popstate', onBack);
}
