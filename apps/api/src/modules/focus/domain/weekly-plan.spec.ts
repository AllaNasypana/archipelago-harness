import {
  MAX_FOCUS_GOALS,
  MAX_PLANNED_ATTENTION,
  MAX_TOTAL_PLANNED_ATTENTION,
  MIN_FOCUS_GOALS,
  MIN_PLANNED_ATTENTION,
  planLimitsRefusalOf,
  planTotalsOf,
} from './weekly-plan.js';

describe('weekly plan bounds (BR-019, WF-AC-04, WF-AC-06, WF-AC-07)', () => {
  it('are 1 to 100 Goals, 1 to 100 each and 100 in total', () => {
    expect([
      MIN_FOCUS_GOALS,
      MAX_FOCUS_GOALS,
      MIN_PLANNED_ATTENTION,
      MAX_PLANNED_ATTENTION,
      MAX_TOTAL_PLANNED_ATTENTION,
    ]).toEqual([1, 100, 1, 100, 100]);
  });
});

describe('planTotalsOf (AC-1, AC-3, WF-AC-09, WF-AC-10)', () => {
  it.each([
    [[40, 30, 20], 90, 10],
    [[100], 100, 0],
    [[1], 1, 99],
    [[20, 20, 20, 20, 20], 100, 0],
    [[99, 1], 100, 0],
    [[50, 49], 99, 1],
  ])(
    'totals %j as %i, unallocated %i, with no Needs Review key',
    (allocations, total, unallocated) => {
      expect(planTotalsOf(allocations)).toEqual({
        totalPlannedAttention: total,
        unallocated,
      });
    },
  );
});

describe('planLimitsRefusalOf (AC-1, BR-019, WF-AC-04, WF-AC-07, D-06-34)', () => {
  it.each<[string, number[], 'goal_count' | 'total_above_max' | null]>([
    ['0 Goals', [], 'goal_count'],
    ['1 Goal at 1', [1], null],
    ['6 Goals at 1', Array<number>(6).fill(1), null],
    ['100 Goals at 1', Array<number>(100).fill(1), null],
    ['1 Goal at 100', [100], null],
    ['5 Goals at 100 in total', [20, 20, 20, 20, 20], null],
    ['2 Goals at 101 in total', [51, 50], 'total_above_max'],
    ['3 Goals far above 100', [100, 100, 100], 'total_above_max'],
    [
      '101 Goals and 101 in total: the count wins',
      Array<number>(101).fill(1),
      'goal_count',
    ],
  ])('%s gives %s', (_name, allocations, refusal) => {
    expect(planLimitsRefusalOf(allocations)).toBe(refusal);
  });
});
