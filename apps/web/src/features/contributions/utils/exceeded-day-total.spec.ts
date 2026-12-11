import type { DurationResult } from '../types';
import { exceededDayTotal } from './exceeded-day-total';

const ok = (minutes: number): DurationResult => ({ ok: true, minutes });

describe('exceededDayTotal (US-04-10-web AC-1, AC-2, AC-3)', () => {
  it.each([
    ['1439 + 1 is 24 h exactly', 1439, ok(1), null],
    ['1440 + 1 is over', 1440, ok(1), 1441],
    ['1380 + 60 is 24 h exactly', 1380, ok(60), null],
    ['1380 + 61 is over', 1380, ok(61), 1441],
    ['0 + 1440 is 24 h exactly', 0, ok(1440), null],
    ['0 + 1 is far below', 0, ok(1), null],
  ])('%s (AC-1, AC-2)', (_name, total, duration, expected) => {
    expect(exceededDayTotal(total, duration)).toBe(expected);
  });

  it.each<[string, DurationResult]>([
    ['a Duration out of range', { ok: false, code: 'duration_range' }],
    ['Minutes over 59', { ok: false, code: 'minutes_range' }],
  ])('is null for %s whatever the total (AC-3)', (_name, duration) => {
    expect(exceededDayTotal(1440, duration)).toBeNull();
  });
});
