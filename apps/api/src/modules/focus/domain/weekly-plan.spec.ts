import {
  MAX_FOCUS_GOALS,
  MAX_PLANNED_ATTENTION,
  MAX_TOTAL_PLANNED_ATTENTION,
  MIN_FOCUS_GOALS,
  MIN_PLANNED_ATTENTION,
  planTotalsOf,
} from './weekly-plan.js';

describe('weekly plan bounds (BR-019, WF-AC-04, WF-AC-06, WF-AC-07)', () => {
  it('are 1 to 5 Goals, 1 to 100 each and 100 in total', () => {
    expect([
      MIN_FOCUS_GOALS,
      MAX_FOCUS_GOALS,
      MIN_PLANNED_ATTENTION,
      MAX_PLANNED_ATTENTION,
      MAX_TOTAL_PLANNED_ATTENTION,
    ]).toEqual([1, 5, 1, 100, 100]);
  });
});

describe('planTotalsOf (AC-1, AC-3, WF-AC-09, WF-AC-10)', () => {
  it.each([
    [[40, 30, 20], 90, 10, true],
    [[100], 100, 0, false],
    [[1], 1, 99, true],
    [[20, 20, 20, 20, 20], 100, 0, false],
    [[99, 1], 100, 0, false],
    [[50, 49], 99, 1, true],
  ])(
    'totals %j as %i, unallocated %i, Needs Review %s',
    (allocations, total, unallocated, needsReview) => {
      expect(planTotalsOf(allocations)).toEqual({
        totalPlannedAttention: total,
        unallocated,
        needsReview,
      });
    },
  );
});
