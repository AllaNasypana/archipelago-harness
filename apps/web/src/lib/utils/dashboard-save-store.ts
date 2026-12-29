/**
 * How many saves that change Dashboard values this tab has made. Module state: it lives as long as
 * the tab and is gone on a reload.
 *
 * It also keeps the note of the last navigation start: a count not later than the request of what
 * that navigation shows. Back and Forward note 0, because the page they show may have been asked
 * for at an earlier, unknown time.
 */
let saves = 0;
let navigationNote: number | null = null;
const listeners = new Set<() => void>();

export function reportDashboardSave(): void {
  saves += 1;
  for (const listener of [...listeners]) listener();
}

export function getDashboardSaves(): number {
  return saves;
}

export function getServerDashboardSaves(): number {
  return 0;
}

export function subscribeDashboardSaves(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function noteNavigationStart(type: 'push' | 'replace' | 'traverse'): void {
  navigationNote = type === 'traverse' ? 0 : saves;
}

export function getNavigationNote(): number | null {
  return navigationNote;
}
