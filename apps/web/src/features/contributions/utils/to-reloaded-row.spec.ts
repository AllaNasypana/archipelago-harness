import type { InfiniteData } from '@tanstack/react-query';
import type { ContributionListItem, ContributionListPage } from '../types';
import { toReloadedRow } from './to-reloaded-row';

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
const pages = (...items: ContributionListItem[][]): InfiniteData<ContributionListPage> => ({
  pages: items.map((page, index) => ({
    items: page,
    nextCursor: index < items.length - 1 ? `c${index}` : null,
  })),
  pageParams: items.map((_page, index) => (index === 0 ? null : `c${index - 1}`)),
});

describe('toReloadedRow (US-04-13-web AC-2, AC-3, AC-4, AC-5)', () => {
  it('is fresh, with the stored row, when the version changed and the row is editable (AC-2)', () => {
    const stored = item('c-1', { version: 5, note: 'Changed elsewhere' });

    const result = toReloadedRow('c-1', 4, pages([stored]));

    expect(result).toMatchObject({ kind: 'fresh' });
    expect(result.kind === 'fresh' && result.row).toMatchObject({
      id: 'c-1',
      version: 5,
      note: 'Changed elsewhere',
      date: '2026-12-03',
      durationMinutes: 150,
    });
  });

  it('is unchanged when the row has the same version (AC-2)', () => {
    expect(toReloadedRow('c-1', 4, pages([item('c-1')]))).toEqual({ kind: 'unchanged' });
  });

  it.each([
    ['its week finalized', { weekFinalized: true }],
    ['its goal archived', { goal: { id: 'g-1', name: 'Run', archived: true, completed: false } }],
    [
      'its goal completed (US-05-17-web AC-5)',
      { goal: { id: 'g-1', name: 'Run', archived: false, completed: true } },
    ],
    ['its project archived', { project: { id: 'p-1', name: 'Health Plan', archived: true } }],
  ] as const)(
    'is locked, with the row, when it has %s and a new version (AC-3)',
    (_name, extra) => {
      const result = toReloadedRow('c-1', 4, pages([item('c-1', { ...extra, version: 6 })]));

      expect(result.kind).toBe('locked');
      expect(result.kind === 'locked' && result.row.version).toBe(6);
    },
  );

  it('is locked even when the version is the same: a locked row is decided before the version (AC-3)', () => {
    expect(toReloadedRow('c-1', 4, pages([item('c-1', { weekFinalized: true })])).kind).toBe(
      'locked',
    );
  });

  it('is gone when no loaded page has the id (AC-4, A1)', () => {
    expect(toReloadedRow('c-1', 4, pages([item('c-2'), item('c-3')]))).toEqual({ kind: 'gone' });
    expect(toReloadedRow('c-1', 4, pages([]))).toEqual({ kind: 'gone' });
  });

  it('finds a row on the second loaded page (AC-2)', () => {
    const result = toReloadedRow('c-9', 4, pages([item('c-1')], [item('c-9', { version: 8 })]));

    expect(result.kind).toBe('fresh');
    expect(result.kind === 'fresh' && result.row.id).toBe('c-9');
  });

  it('is unchanged, never gone, when the list has no data: a missing cache is no proof of deletion (AC-2, AC-5)', () => {
    expect(toReloadedRow('c-1', 4, undefined)).toEqual({ kind: 'unchanged' });
  });
});
