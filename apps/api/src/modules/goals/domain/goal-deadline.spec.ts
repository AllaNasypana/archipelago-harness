import { isDeadlineRefused } from './goal-deadline.js';

const TODAY = '2026-06-15';

describe('isDeadlineRefused (BR-008, GOAL-AC-06, D-04-18)', () => {
  it.each([
    [
      'a day before today, stored null (Create or first set)',
      '2026-06-14',
      null,
    ],
    ['the previous year end, stored null', '2025-12-31', null],
    ['the earliest date, stored null', '0001-01-01', null],
    ['past A to a different past B', '2026-05-01', '2026-04-01'],
    ['past, stored a future date', '2026-06-14', '2026-07-01'],
  ])('refuses %s (AC-1, AC-3)', (_label, deadline, stored) => {
    expect(isDeadlineRefused({ deadline, stored }, TODAY)).toBe(true);
  });

  it.each([
    ['today, stored null', '2026-06-15', null],
    ['tomorrow, stored null', '2026-06-16', null],
    ['the latest date, stored null', '9999-12-31', null],
    ['today, stored past', '2026-06-15', '2026-01-01'],
  ])('accepts %s (AC-1, AC-3)', (_label, deadline, stored) => {
    expect(isDeadlineRefused({ deadline, stored }, TODAY)).toBe(false);
  });

  it('accepts a past Deadline equal to the stored one (AC-5)', () => {
    expect(
      isDeadlineRefused(
        { deadline: '2026-01-01', stored: '2026-01-01' },
        TODAY,
      ),
    ).toBe(false);
  });

  it.each([['2026-01-01'], [null]])(
    'accepts a null Deadline whatever is stored (%j) (AC-5)',
    (stored) => {
      expect(isDeadlineRefused({ deadline: null, stored }, TODAY)).toBe(false);
    },
  );

  it('compares calendar dates, not strings of another length: a later year is accepted (AC-1)', () => {
    expect(
      isDeadlineRefused({ deadline: '2027-01-01', stored: null }, '2026-12-31'),
    ).toBe(false);
  });
});
