import type { BackgroundMark, MarkedQueryState, RereadSnapshot } from '@/types/page-reread';

const owners = new Set<string>();
const listeners = new Set<() => void>();
const SERVER_SNAPSHOT: RereadSnapshot = { isHeld: false, marks: new Map() };
let snapshot: RereadSnapshot = SERVER_SNAPSHOT;

function publish(isHeld: boolean, marks: ReadonlyMap<string, BackgroundMark>) {
  snapshot = { isHeld, marks };
  for (const listener of [...listeners]) listener();
}

function replaceMarks(change: (marks: Map<string, BackgroundMark>) => void) {
  const marks = new Map(snapshot.marks);
  change(marks);
  publish(snapshot.isHeld, marks);
}

/** One owner's hold on the server refresh; the same call twice is one hold. */
export function setRereadHold(owner: string, isHeld: boolean): void {
  if (owners.has(owner) === isHeld) return;
  if (isHeld) owners.add(owner);
  else owners.delete(owner);
  publish(owners.size > 0, snapshot.marks);
}

export function markPending(hash: string, state: MarkedQueryState, isKept = false): void {
  replaceMarks((marks) =>
    marks.set(hash, { phase: 'pending', ...pick(state), ...(isKept && { isKept: true as const }) }),
  );
}

export function settleMark(hash: string, state: MarkedQueryState): void {
  replaceMarks((marks) => marks.set(hash, { phase: 'settled', ...pick(state) }));
}

export function dropMark(hash: string): void {
  if (!snapshot.marks.has(hash)) return;
  replaceMarks((marks) => marks.delete(hash));
}

export function dropPendingMarks(): void {
  if (![...snapshot.marks.values()].some((mark) => mark.phase === 'pending')) return;
  replaceMarks((marks) => {
    for (const [hash, mark] of marks) {
      if (mark.phase !== 'pending') continue;
      if (mark.isKept) marks.set(hash, { phase: 'settled', ...pick(mark) });
      else marks.delete(hash);
    }
  });
}

export function dropAllMarks(): void {
  if (snapshot.marks.size === 0) return;
  publish(snapshot.isHeld, new Map());
}

export function subscribeRereadStore(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

export function getRereadSnapshot(): RereadSnapshot {
  return snapshot;
}

export function getServerRereadSnapshot(): RereadSnapshot {
  return SERVER_SNAPSHOT;
}

function pick({ dataUpdatedAt, errorUpdateCount }: MarkedQueryState): MarkedQueryState {
  return { dataUpdatedAt, errorUpdateCount };
}
