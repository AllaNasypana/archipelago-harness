/**
 * How many saves that change Dashboard values this tab has made. Module state: it lives as long as
 * the tab and is gone on a reload.
 */
let saves = 0;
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
