import { markFilterFocus, takeFilterFocus } from './pending-filter-focus';

beforeEach(() => {
  takeFilterFocus('/en/goals');
});

describe('pending filter focus', () => {
  it('returns the marked control for the marked href, then nothing (AC-1)', () => {
    markFilterFocus({ control: 'status', href: '/en/goals?status=active' });

    expect(takeFilterFocus('/en/goals?status=active')).toBe('status');
    expect(takeFilterFocus('/en/goals?status=active')).toBeNull();
  });

  it('returns null when nothing is marked (AC-1)', () => {
    expect(takeFilterFocus('/en/goals')).toBeNull();
  });

  it('returns null for another href and clears the mark (AC-1)', () => {
    markFilterFocus({ control: 'priority', href: '/en/goals?priority=1' });

    expect(takeFilterFocus('/en/goals?priority=2')).toBeNull();
    expect(takeFilterFocus('/en/goals?priority=1')).toBeNull();
  });

  it('is overwritten by a later mark (AC-1)', () => {
    markFilterFocus({ control: 'view', href: '/en/goals?view=all' });
    markFilterFocus({ control: 'projectId', href: '/en/goals?view=all' });

    expect(takeFilterFocus('/en/goals?view=all')).toBe('projectId');
  });
});
