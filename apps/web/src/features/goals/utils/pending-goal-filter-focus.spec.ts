import { markGoalFilterFocus, takeGoalFilterFocus } from './pending-goal-filter-focus';

beforeEach(() => {
  takeGoalFilterFocus('/en/goals');
});

describe('pending goal filter focus', () => {
  it('returns the marked control for the marked href, then nothing (AC-1)', () => {
    markGoalFilterFocus({ control: 'status', href: '/en/goals?status=active' });

    expect(takeGoalFilterFocus('/en/goals?status=active')).toBe('status');
    expect(takeGoalFilterFocus('/en/goals?status=active')).toBeNull();
  });

  it('returns null when nothing is marked (AC-1)', () => {
    expect(takeGoalFilterFocus('/en/goals')).toBeNull();
  });

  it('returns null for another href and clears the mark (AC-1)', () => {
    markGoalFilterFocus({ control: 'priority', href: '/en/goals?priority=1' });

    expect(takeGoalFilterFocus('/en/goals?priority=2')).toBeNull();
    expect(takeGoalFilterFocus('/en/goals?priority=1')).toBeNull();
  });

  it('is overwritten by a later mark (AC-1)', () => {
    markGoalFilterFocus({ control: 'view', href: '/en/goals?view=all' });
    markGoalFilterFocus({ control: 'projectId', href: '/en/goals?view=all' });

    expect(takeGoalFilterFocus('/en/goals?view=all')).toBe('projectId');
  });
});
