import { isAfterToday } from './contribution-date.js';

describe('isAfterToday (AC-2, AC-4, BR-013)', () => {
  it.each([
    ['2026-03-10', '2026-03-10', false, 'today is not after itself'],
    ['2026-03-09', '2026-03-10', false, 'yesterday'],
    ['2026-03-11', '2026-03-10', true, 'tomorrow'],
    ['2027-01-01', '2026-12-31', true, 'across the year boundary, after'],
    ['2026-12-31', '2027-01-01', false, 'across the year boundary, before'],
    ['0001-01-01', '2026-03-10', false, 'the lowest date'],
    ['9999-12-31', '2026-03-10', true, 'the highest date'],
  ])('%s against today %s is %s (%s)', (date, today, expected) => {
    expect(isAfterToday(date, today)).toBe(expected);
  });
});
