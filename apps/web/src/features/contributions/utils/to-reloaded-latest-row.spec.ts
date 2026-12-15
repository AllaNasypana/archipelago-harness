import type { ContributionListItem, LatestContributionsOutcome } from '../types';
import { toReloadedLatestRow } from './to-reloaded-latest-row';

const item = (id: string, extra: Partial<ContributionListItem> = {}): ContributionListItem => ({
  id,
  version: 4,
  date: '2026-12-03',
  durationMinutes: 150,
  note: 'Morning run',
  weekFinalized: false,
  goal: { id: 'g-1', name: 'Run', archived: false, completed: false },
  project: { id: 'p-1', name: 'Health Plan', archived: false },
  ...extra,
});
const items = (...rows: ContributionListItem[]): LatestContributionsOutcome => ({
  kind: 'items',
  items: rows,
});

describe('toReloadedLatestRow (US-05-18-web AC-4, C2; US-05-19-web AC-5, AC-6)', () => {
  it.each([
    ['no data', undefined],
    ['a session end', { kind: 'session_ended' } as const],
    ['a failed read', { kind: 'failed' } as const],
  ])('is unchanged, never gone, for %s (AC-4)', (_name, data) => {
    expect(toReloadedLatestRow('c-1', 4, data)).toEqual({ kind: 'unchanged' });
  });

  it('is left, never gone, when the entry is missing from the five newest (AC-4, C2; US-05-19-web AC-6)', () => {
    expect(toReloadedLatestRow('c-1', 4, items(item('c-2'), item('c-3')))).toEqual({
      kind: 'left',
    });
    expect(toReloadedLatestRow('c-1', 4, items())).toEqual({ kind: 'left' });
  });

  it('is unchanged for the same version of an editable row (AC-4)', () => {
    expect(toReloadedLatestRow('c-1', 4, items(item('c-1')))).toEqual({ kind: 'unchanged' });
  });

  it('is fresh, with the re-read row, for another version of an editable row (AC-4)', () => {
    const stored = item('c-1', { version: 5, note: 'Changed elsewhere' });

    const result = toReloadedLatestRow('c-1', 4, items(item('c-2'), stored));

    expect(result.kind).toBe('fresh');
    expect(result.kind === 'fresh' && result.row).toMatchObject({
      id: 'c-1',
      version: 5,
      note: 'Changed elsewhere',
    });
  });

  it.each([
    ['its week finalized', { weekFinalized: true }],
    ['its Goal archived', { goal: { id: 'g-1', name: 'Run', archived: true, completed: false } }],
    ['its Goal completed', { goal: { id: 'g-1', name: 'Run', archived: false, completed: true } }],
    ['its Project archived', { project: { id: 'p-1', name: 'Health Plan', archived: true } }],
  ] as const)('is locked, with the row, for %s, whatever its version (AC-4)', (_name, extra) => {
    const same = toReloadedLatestRow('c-1', 4, items(item('c-1', extra)));
    const other = toReloadedLatestRow('c-1', 4, items(item('c-1', { ...extra, version: 9 })));

    expect(same.kind).toBe('locked');
    expect(other.kind).toBe('locked');
    expect(other.kind === 'locked' && other.row.version).toBe(9);
  });
});
