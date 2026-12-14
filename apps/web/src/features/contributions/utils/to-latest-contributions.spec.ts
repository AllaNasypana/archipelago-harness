import type { ContributionPage } from '@/lib/api/list-contributions';
import { toLatestContributions } from './to-latest-contributions';

const row = (n: number, note: string | null = 'Morning run') => ({
  id: `c-${n}`,
  date: '2026-11-23',
  durationMinutes: 90,
  note,
  weekFinalized: true,
  version: 1,
  goal: { id: `g-${n}`, name: `Goal ${n}`, archived: false, completed: false },
  project: { id: 'p-1', name: 'Health Plan', archived: false },
});

describe('toLatestContributions (US-04-11-web AC-7)', () => {
  it('keeps id, date, durationMinutes and note and drops goal, project, weekFinalized and the cursor (AC-7)', () => {
    const page: ContributionPage = { items: [row(1), row(2, null)], nextCursor: 'CUR' };

    expect(toLatestContributions(page)).toEqual([
      { id: 'c-1', date: '2026-11-23', durationMinutes: 90, note: 'Morning run' },
      { id: 'c-2', date: '2026-11-23', durationMinutes: 90, note: null },
    ]);
  });

  it('keeps the order of the page (AC-7)', () => {
    const page: ContributionPage = { items: [row(3), row(1), row(2)], nextCursor: null };

    expect(toLatestContributions(page).map((entry) => entry.id)).toEqual(['c-3', 'c-1', 'c-2']);
  });

  it('answers an empty list for an empty page (AC-7)', () => {
    expect(toLatestContributions({ items: [], nextCursor: null })).toEqual([]);
  });
});
