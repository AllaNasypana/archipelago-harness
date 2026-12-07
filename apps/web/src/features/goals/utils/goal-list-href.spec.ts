import type { GoalListFilters } from '../types';
import { goalListHref, goalListSearchParams, hasGoalFilters } from './goal-list-href';

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const f = (extra: Partial<GoalListFilters> = {}): GoalListFilters => ({ view: 'active', ...extra });

describe('goalListHref', () => {
  it.each(['en', 'uk'] as const)(
    'is the bare path without a query by default for %s (AC-2)',
    (locale) => {
      expect(goalListHref(locale, f())).toBe(`/${locale}/goals`);
    },
  );

  it.each([
    [f({ view: 'archived' }), '?view=archived'],
    [f({ view: 'all' }), '?view=all'],
    [f({ status: 'completed' }), '?status=completed'],
    [f({ status: 'active' }), '?status=active'],
    [f({ projectId: ID }), `?projectId=${ID}`],
    [f({ priority: '2' }), '?priority=2'],
  ])('writes only the set key (AC-2)', (filters, query) => {
    expect(goalListHref('en', filters)).toBe(`/en/goals${query}`);
  });

  it('omits view for Active and keeps the other filters (AC-2)', () => {
    expect(goalListHref('en', f({ status: 'completed', priority: '1' }))).toBe(
      '/en/goals?status=completed&priority=1',
    );
  });

  it('writes all four in the order view, status, projectId, priority (AC-2)', () => {
    expect(
      goalListHref('uk', {
        priority: '3',
        projectId: ID,
        status: 'active',
        view: 'archived',
      }),
    ).toBe(`/uk/goals?view=archived&status=active&projectId=${ID}&priority=3`);
  });
});

describe('hasGoalFilters', () => {
  it('is false for the default state (AC-4)', () => {
    expect(hasGoalFilters(f())).toBe(false);
  });

  it.each([
    f({ view: 'all' }),
    f({ view: 'archived' }),
    f({ status: 'active' }),
    f({ status: 'completed' }),
    f({ projectId: ID }),
    f({ priority: '1' }),
  ])('is true when anything differs from the default (AC-4)', (filters) => {
    expect(hasGoalFilters(filters)).toBe(true);
  });
});

describe('goalListSearchParams (US-03-16-web)', () => {
  it.each([
    f(),
    f({ view: 'archived' }),
    f({ status: 'completed', priority: '1' }),
    f({ projectId: ID }),
    { priority: '3', projectId: ID, status: 'active', view: 'all' } as GoalListFilters,
  ])('is the query of goalListHref for %j (AC-3)', (filters) => {
    const query = goalListHref('en', filters).split('?')[1] ?? '';

    expect(goalListSearchParams(filters).toString()).toBe(query);
  });
});
