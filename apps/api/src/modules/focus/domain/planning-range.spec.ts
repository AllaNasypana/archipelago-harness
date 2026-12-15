import {
  isPlannable,
  PLAN_HORIZON_WEEKS,
  planningRefusalOf,
  type PlanningRangeValue,
} from './planning-range.js';

const range: PlanningRangeValue = {
  currentWeekStart: '2026-03-16',
  lastPlannableWeekStart: '2026-04-13',
};

describe('planning range (AC-3, BR-020 D40)', () => {
  it('plans the current week and 4 weeks after it (AC-3)', () => {
    expect(PLAN_HORIZON_WEEKS).toBe(4);
  });

  it.each([
    ['the current Monday', '2026-03-16'],
    ['the next Monday', '2026-03-23'],
    ['the last plannable Monday (C+4w)', '2026-04-13'],
  ])('is plannable for %s (AC-3)', (_name, week) => {
    expect(isPlannable(week, range)).toBe(true);
  });

  it.each([
    ['the Monday before the current one (C-1w)', '2026-03-09'],
    ['the Monday after the last plannable (C+5w)', '2026-04-20'],
    ['a far future Monday', '9999-12-20'],
    ['a far past Monday', '0001-01-01'],
  ])('is not plannable for %s (AC-3)', (_name, week) => {
    expect(isPlannable(week, range)).toBe(false);
  });
});

describe('planningRefusalOf (US-06-04-api AC-2, AC-3, D-06-14)', () => {
  it.each([
    ['the Monday before the current one (C-1w)', '2026-03-09', 'week_in_past'],
    ['a far past Monday', '0001-01-01', 'week_in_past'],
    ['the current Monday', '2026-03-16', null],
    ['the next Monday', '2026-03-23', null],
    ['the last plannable Monday (C+4w)', '2026-04-13', null],
    [
      'the Monday after the last plannable (C+5w)',
      '2026-04-20',
      'week_beyond_planning_range',
    ],
    ['a far future Monday', '9999-12-20', 'week_beyond_planning_range'],
  ])('answers for %s (AC-2, AC-3)', (_name, week, refusal) => {
    expect(planningRefusalOf(week, range)).toBe(refusal);
  });

  it('is null exactly when isPlannable (AC-3)', () => {
    for (const week of [
      '2026-03-09',
      '2026-03-16',
      '2026-04-13',
      '2026-04-20',
    ]) {
      expect(planningRefusalOf(week, range) === null).toBe(
        isPlannable(week, range),
      );
    }
  });
});
