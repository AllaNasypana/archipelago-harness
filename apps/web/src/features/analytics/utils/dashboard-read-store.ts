import { getDashboardSaves, getNavigationNote } from '@/lib/utils/dashboard-save-store';
import type { DashboardEntry, DashboardPeriod, DashboardRead } from '../types';

/**
 * What this tab opened, showed and reported of the Dashboard. A read is stamped with a save count
 * not later than its request; a stamp below the current count makes it outdated.
 */

/** The stamp of the next read of each entry: a period of one `bfcacheId`. */
const askedByEntry = new Map<string, number>();
const stampByRead = new Map<string, number>();
const snapshotByWeek = new Map<string, string>();
/** The outdated reads already read again, until the page is hidden. */
const claimed = new Set<string>();
const listeners = new Set<() => void>();
let entry: DashboardEntry | null = null;
/** An entry released and not yet known to be gone. */
let released: DashboardEntry | null = null;
let usedSaves = 0;
/** The stamp of the values on screen, `null` with none. */
let valuesStamp: number | null = null;
let line: number | null = null;
let lines = 0;

const keyOf = ({ bfcacheId, period }: DashboardEntry) => `${bfcacheId} ${period}`;

function notify() {
  for (const listener of [...listeners]) listener();
}

function setLine(next: number | null) {
  if (line === next) return;
  line = next;
  notify();
}

function setValuesStamp(next: number | null) {
  if (valuesStamp === next) return;
  valuesStamp = next;
  notify();
}

/** A change of period uses the saves up; nothing of the other week stays. */
function changePeriod() {
  usedSaves = getDashboardSaves();
  setValuesStamp(null);
  setLine(null);
}

function hide() {
  entry = null;
  setValuesStamp(null);
  claimed.clear();
  setLine(null);
}

/**
 * The page is shown at an entry. The returned release is a hide, unless the same page is shown
 * again in the same task: React's Strict Mode, or a change of period.
 */
export function showDashboard(bfcacheId: string, period: DashboardPeriod): () => void {
  const left = released;
  released = null;
  if (left && left.bfcacheId !== bfcacheId) hide();
  else if (left && left.period !== period) changePeriod();

  const shown = { bfcacheId, period };
  entry = shown;
  if (!askedByEntry.has(keyOf(shown))) {
    askedByEntry.set(keyOf(shown), getNavigationNote() ?? getDashboardSaves());
  }

  return () => {
    released = shown;
    queueMicrotask(() => {
      if (released !== shown) return;
      released = null;
      hide();
    });
  };
}

export function showDashboardRead({ id, week }: DashboardRead): void {
  const saves = getDashboardSaves();
  const key = entry && keyOf(entry);
  const isNew = !stampByRead.has(id);
  const stamp = stampByRead.get(id) ?? (key ? (askedByEntry.get(key) ?? saves) : saves);
  stampByRead.set(id, stamp);
  if (key) askedByEntry.set(key, saves);

  if (stamp < saves) {
    setValuesStamp(null);
    return;
  }
  if (!week) return;
  setValuesStamp(stamp);
  if (!isNew) return;

  const remembered = snapshotByWeek.get(week.weekStart);
  snapshotByWeek.set(week.weekStart, week.snapshot);
  const hasUnused = saves > usedSaves;
  usedSaves = saves;
  if (hasUnused && remembered !== undefined && remembered !== week.snapshot) {
    lines += 1;
    setLine(lines);
  }
}

/** True once per shown read until a hide, when that read is outdated now. */
export function claimDashboardReread(id: string): boolean {
  const stamp = stampByRead.get(id);
  if (stamp === undefined || stamp >= getDashboardSaves() || claimed.has(id)) return false;
  claimed.add(id);
  return true;
}

export function hasDashboardValuesOnScreen(): boolean {
  return valuesStamp !== null && valuesStamp >= getDashboardSaves();
}

export function getUpdatedLine(): number | null {
  return line;
}

export function endUpdatedLine(ended: number): void {
  if (line === ended) setLine(null);
}

export function subscribeDashboardReads(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}
