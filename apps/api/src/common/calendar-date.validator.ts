import { registerDecorator } from 'class-validator';

const DATE_PATTERN = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/;

const isLeapYear = (year: number) =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

/** A real Gregorian date, years 0001-9999: pure arithmetic, since `Date` rolls `02-30` over (D-03-16). */
export function isCalendarDate(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;
  const [year, month, day] = [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
  ];
  return (
    year >= 1 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month)
  );
}

/** Registered as `calendarDate`, so the `fieldErrors` code is `calendar_date`; `max` (`YYYY-MM-DD`) is an inclusive upper bound. */
export function IsCalendarDate(options?: { max?: string }): PropertyDecorator {
  const max = options?.max;
  return (target, propertyName) =>
    registerDecorator({
      name: 'calendarDate',
      target: target.constructor,
      propertyName: propertyName as string,
      validator: {
        validate: (value: unknown) =>
          isCalendarDate(value) &&
          (max === undefined || (value as string) <= max),
      },
    });
}
