import { plannedTotalOf } from './planned-total-of';

describe('plannedTotalOf (US-06-11-web AC-1, C1)', () => {
  it.each([
    ['the sum of the stored percents', [60, 40], 100],
    ['a stored sum below 100', [30, 25], 55],
    ['no Goals', [], 0],
  ])('adds %s (AC-1)', (_name, percents, expected) => {
    expect(plannedTotalOf(percents.map((plannedAttention) => ({ plannedAttention })))).toBe(
      expected,
    );
  });
});
