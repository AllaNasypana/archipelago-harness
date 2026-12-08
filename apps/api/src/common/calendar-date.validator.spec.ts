import { validateSync } from 'class-validator';
import { IsCalendarDate } from './calendar-date.validator.js';

/** The class is built per call: the decorator runs when the class is defined. */
function check(
  value: unknown,
  options?: { max?: string },
): { valid: boolean; codes: string[] } {
  class Probe {
    @IsCalendarDate(options)
    date!: unknown;
  }
  const probe = Object.assign(new Probe(), { date: value });
  const errors = validateSync(probe);
  return {
    valid: errors.length === 0,
    codes: errors.flatMap((error) => Object.keys(error.constraints ?? {})),
  };
}

describe('IsCalendarDate (AC-3, D-03-16; moved from goals, US-04-02-api)', () => {
  it('reports the code calendarDate, which the pipe writes as calendar_date', () => {
    expect(check('2026-02-30')).toEqual({
      valid: false,
      codes: ['calendarDate'],
    });
  });

  it.each([[5], [{}], [['2026-01-01']], [true], [null], [undefined]])(
    'rejects the non-string %j',
    (value) => {
      expect(check(value).valid).toBe(false);
    },
  );

  it.each([2000, 2028, 2024, 400, 1600])(
    'accepts 02-29 of the leap year %i',
    (year) => {
      expect(check(`${String(year).padStart(4, '0')}-02-29`).valid).toBe(true);
    },
  );

  it.each([1900, 2100, 2026, 2027, 1])(
    'rejects 02-29 of the common year %i',
    (year) => {
      expect(check(`${String(year).padStart(4, '0')}-02-29`).valid).toBe(false);
    },
  );

  it.each([
    ['01', 31],
    ['02', 28],
    ['03', 31],
    ['04', 30],
    ['05', 31],
    ['06', 30],
    ['07', 31],
    ['08', 31],
    ['09', 30],
    ['10', 31],
    ['11', 30],
    ['12', 31],
  ] as const)('month %s ends on day %i in 2026', (month, last) => {
    expect(check(`2026-${month}-${String(last).padStart(2, '0')}`).valid).toBe(
      true,
    );
    expect(
      check(`2026-${month}-${String(last + 1).padStart(2, '0')}`).valid,
    ).toBe(false);
  });

  it.each(['2026-02-30', '2026-02-31', '2028-02-30'])(
    'does not roll %s over to the next month',
    (value) => {
      expect(check(value).valid).toBe(false);
    },
  );

  describe('max (AC-3)', () => {
    const options = { max: '9999-12-26' };

    it.each(['9999-12-26', '9999-12-25', '2026-06-15', '0001-01-01'])(
      'accepts %s, equal to or below max',
      (value) => {
        expect(check(value, options).valid).toBe(true);
      },
    );

    it.each(['9999-12-27', '9999-12-31'])(
      'rejects %s, over max, with the same code calendarDate',
      (value) => {
        expect(check(value, options)).toEqual({
          valid: false,
          codes: ['calendarDate'],
        });
      },
    );

    it.each(['2026-02-30', '', '2026-1-1', '20260101', '0000-01-01'])(
      'still rejects the invalid %j',
      (value) => {
        expect(check(value, options).valid).toBe(false);
      },
    );

    it('imposes no upper bound without max', () => {
      expect(check('9999-12-31').valid).toBe(true);
    });
  });
});
