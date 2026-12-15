import {
  isPlannable,
  PLAN_HORIZON_WEEKS,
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
