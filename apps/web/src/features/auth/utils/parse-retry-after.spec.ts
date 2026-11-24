import { parseRetryAfter } from './parse-retry-after';

describe('parseRetryAfter', () => {
  it.each([
    ['30', 30],
    ['1', 1],
  ])('returns the positive integer for %j (AC-4)', (value, expected) => {
    expect(parseRetryAfter(value)).toBe(expected);
  });

  it.each([
    ['zero', '0'],
    ['a negative number', '-1'],
    ['a decimal', '1.5'],
    ['a leading space', ' 30'],
    ['an HTTP date', 'Wed, 21 Oct 2026 07:28:00 GMT'],
    ['an empty string', ''],
    ['null', null],
  ])('returns null for %s (AC-4)', (_name, value) => {
    expect(parseRetryAfter(value)).toBeNull();
  });
});
