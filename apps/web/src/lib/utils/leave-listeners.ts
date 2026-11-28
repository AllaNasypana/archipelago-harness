/** Asks the browser to confirm closing or reloading the tab, and reports browser Back. Returns the remover. */
export function attachLeaveListeners({ onBack }: { onBack: () => void }): () => void {
  const confirmUnload = (event: BeforeUnloadEvent) => event.preventDefault();

  window.addEventListener('beforeunload', confirmUnload);
  window.addEventListener('popstate', onBack);
  return () => {
    window.removeEventListener('beforeunload', confirmUnload);
    window.removeEventListener('popstate', onBack);
  };
}
