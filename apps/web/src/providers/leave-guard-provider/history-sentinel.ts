const SENTINEL_KEY = 'leaveGuardSentinel';

type HistoryState = Record<string, unknown> | null;

/**
 * Pushes one marked entry for the current URL on top of the page's own, keeping the state keys
 * Next.js stored.
 */
export function pushSentinel(): void {
  const state = window.history.state as HistoryState;
  window.history.pushState({ ...state, [SENTINEL_KEY]: true }, '', window.location.href);
}

/** Puts the marker back on the current entry, keeping the state keys Next.js stored. */
export function markSentinel(): void {
  const state = window.history.state as HistoryState;
  window.history.replaceState({ ...state, [SENTINEL_KEY]: true }, '');
}

export function isOnSentinel(): boolean {
  return (window.history.state as HistoryState)?.[SENTINEL_KEY] === true;
}
