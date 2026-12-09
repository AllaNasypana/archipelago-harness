import { deadlineVectors } from '@archipelago/shared/validation-vectors';
import { isCalendarDate } from './is-calendar-date';

describe('isCalendarDate (D-03-16, ADR-004)', () => {
  it.each(deadlineVectors.accept.map((v) => [v.note, v.value] as const))(
    'accepts the vector "%s"',
    (_note, value) => {
      expect(isCalendarDate(value)).toBe(true);
    },
  );

  it.each(deadlineVectors.reject.map((v) => [v.note, v.value] as const))(
    'rejects the vector "%s"',
    (_note, value) => {
      expect(() => isCalendarDate(value)).not.toThrow();
      expect(isCalendarDate(value)).toBe(false);
    },
  );

  it.each([
    ['2026-02-30', false],
    ['0000-01-01', false],
    ['9999-12-31', true],
    ['0001-01-01', true],
    ['2024-02-29', true],
    ['2100-02-29', false],
  ])('answers %s with %s without rolling the date over', (value, expected) => {
    expect(isCalendarDate(value)).toBe(expected);
  });
});
