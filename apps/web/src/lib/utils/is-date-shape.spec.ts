import { isDateShape } from './is-date-shape';

describe('isDateShape (US-04-13-web AC-1)', () => {
  it.each(['2026-12-09', '2026-01-01', '0001-01-01'])('accepts %s (AC-1)', (value) => {
    expect(isDateShape(value)).toBe(true);
  });

  it.each([
    ['one-digit month and day', '2026-1-1'],
    ['empty', ''],
    ['trailing text', '2026-12-09T00:00'],
    ['leading text', ' 2026-12-09'],
    ['slashes', '2026/12/09'],
    ['a trailing newline', '2026-12-09\n'],
    ['null', null],
    ['undefined', undefined],
    ['a number', 20261209],
    ['an array', ['2026-12-09']],
  ])('rejects %s (AC-1)', (_name, value) => {
    expect(isDateShape(value)).toBe(false);
  });
});
