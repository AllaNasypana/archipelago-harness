import { deviationOf } from './dashboard.js';

describe('deviationOf (US-07-01-api AC-2, AC-3, BR-027)', () => {
  it.each([
    ['positive', 55, 40, 15],
    ['negative', 25, 40, -15],
    ['minus Planned for an Actual of 0', 0, 40, -40],
    ['an unrounded third', 100 / 3, 40, 100 / 3 - 40],
  ])('is %s (AC-2)', (_name, actual, planned, expected) => {
    expect(deviationOf(actual, planned)).toBe(expected);
  });

  it('is null, never 0, when there is no Actual (AC-3)', () => {
    expect(deviationOf(null, 40)).toBeNull();
  });
});
