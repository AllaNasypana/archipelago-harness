/**
 * The saves still running, outside React: a save goes on after its page is left, and Log out and
 * the next read of the answers wait for it.
 */
const SAVES_WAIT_MS = 5000;

const running = new Set<Promise<unknown>>();
const idleListeners = new Set<() => void>();
let signingOut = false;

export function trackSave(save: Promise<unknown>): void {
  running.add(save);
  const end = () => {
    running.delete(save);
    if (running.size === 0) idleListeners.forEach((listener) => listener());
  };
  void save.then(end, end);
}

/** Ends when no save runs, at the latest after 5 s or on `pagehide`. Never rejects. */
export function savesEnded(): Promise<void> {
  if (running.size === 0) return Promise.resolve();
  return new Promise((resolve) => {
    const end = () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', end);
      idleListeners.delete(end);
      resolve();
    };
    const timer = setTimeout(end, SAVES_WAIT_MS);
    window.addEventListener('pagehide', end);
    idleListeners.add(end);
  });
}

/** While signing out, a save that finds the session gone does not redirect. */
export function setSigningOut(value: boolean): void {
  signingOut = value;
}

export function isSigningOut(): boolean {
  return signingOut;
}
