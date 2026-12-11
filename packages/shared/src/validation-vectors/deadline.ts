// D-03-16 (GOAL-AC-05, GOAL-AC-06): a Goal Deadline is a real calendar date written as ASCII
// `YYYY-MM-DD`, year 0001-9999, month 01-12, a day within the month under the Gregorian leap rule;
// the set is format only: position relative to today is a use-case rule (BR-008, D-04-18). `null`
// and an absent value mean no Deadline and are tested beside the DTO, not here. Mirrored by
// class-validator (api) and Zod (web) (ADR-004).
import type { VectorSet } from './sign-in.js';

export const deadlineVectors: VectorSet = {
  accept: [
    { value: '2026-06-15', note: 'an ordinary date' },
    { value: '1999-12-31', note: 'a well-formed date; past or future is not a format matter' },
    { value: '0001-01-01', note: 'lower bound, year 0001' },
    { value: '9999-12-31', note: 'upper bound, year 9999' },
    { value: '2028-02-29', note: 'leap day, divisible by 4' },
    { value: '2000-02-29', note: 'leap day, divisible by 400' },
    { value: '2026-01-31', note: 'a 31-day month end' },
  ],
  reject: [
    { value: '', note: 'empty text is not a date' },
    { value: '0000-01-01', note: 'year 0000 is below the bound' },
    { value: '2027-02-29', note: 'not a leap year' },
    { value: '1900-02-29', note: 'divisible by 100 but not by 400' },
    { value: '2026-02-30', note: 'February has no 30th' },
    { value: '2026-04-31', note: 'April has 30 days' },
    { value: '2026-13-01', note: 'month 13' },
    { value: '2026-00-10', note: 'month 00' },
    { value: '2026-01-00', note: 'day 00' },
    { value: '2026-1-1', note: 'one-digit month and day' },
    { value: '26-01-01', note: 'two-digit year' },
    { value: '20260101', note: 'no separators' },
    { value: '2026/01/01', note: 'slashes' },
    { value: '2026-01-01T00:00:00Z', note: 'a date-time' },
    { value: '2026-01-01 ', note: 'trailing space' },
    { value: '+02026-01-01', note: 'signed extended year' },
    { value: '２０２６-01-01', note: 'full-width digits' },
    { value: '٢٠٢٦-01-01', note: 'Arabic-Indic digits' },
  ],
};
