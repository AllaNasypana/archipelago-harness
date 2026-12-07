import type { GoalListFilters } from '../types';
import { goalListKeyFilters, sameGoalListFilters } from './goal-list-key-filters';

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e';
const OTHER = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const f = (extra: Partial<GoalListFilters> = {}): GoalListFilters => ({ view: 'active', ...extra });

describe('goalListKeyFilters', () => {
  it('is the default state for no parameters (AC-3)', () => {
    expect(goalListKeyFilters(new URLSearchParams())).toEqual(f());
  });

  it('lower-cases an uppercase Project id and keeps an unknown one: no Project normalization (AC-3)', () => {
    expect(goalListKeyFilters(new URLSearchParams({ projectId: ID.toUpperCase() }))).toEqual(
      f({ projectId: ID }),
    );
  });

  it('parses a full combination and drops invalid values and unknown keys (AC-3)', () => {
    const params = new URLSearchParams(
      `view=all&status=completed&priority=2&projectId=${ID}&cursor=abc&x=1`,
    );

    expect(goalListKeyFilters(params)).toEqual(
      f({ view: 'all', status: 'completed', priority: '2', projectId: ID }),
    );
    expect(goalListKeyFilters(new URLSearchParams('view=nope&priority=9&status=x'))).toEqual(f());
  });

  it('treats a repeated key as no filter (AC-3)', () => {
    expect(goalListKeyFilters(new URLSearchParams('view=all&view=archived'))).toEqual(f());
  });
});

describe('sameGoalListFilters', () => {
  it('is true for equal filters, an absent filter equal to an absent filter (AC-3)', () => {
    expect(sameGoalListFilters(f(), f())).toBe(true);
    expect(
      sameGoalListFilters(
        f({ view: 'all', status: 'active', projectId: ID, priority: '1' }),
        f({ view: 'all', status: 'active', projectId: ID, priority: '1' }),
      ),
    ).toBe(true);
  });

  it.each([
    ['view', f({ view: 'archived' })],
    ['status', f({ status: 'completed' })],
    ['projectId', f({ projectId: OTHER })],
    ['priority', f({ priority: '3' })],
  ])('is false when only %s differs, in both directions (AC-3)', (_field, other) => {
    const base = f({ status: 'active', projectId: ID, priority: '2' });

    expect(sameGoalListFilters(base, { ...base, ...other })).toBe(false);
    expect(sameGoalListFilters({ ...base, ...other }, base)).toBe(false);
  });

  it('is false for a set filter against an absent one (AC-3)', () => {
    expect(sameGoalListFilters(f(), f({ status: 'active' }))).toBe(false);
    expect(sameGoalListFilters(f({ projectId: ID }), f())).toBe(false);
  });
});
