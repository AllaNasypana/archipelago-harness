import { registerDecorator, type ValidationArguments } from 'class-validator';
import { isCalendarDate } from '../../../common/calendar-date.validator.js';

/**
 * Registered as `dateRangeOrder`, so the `fieldErrors` code is `date_range_order` (D-04-25). Put on
 * `from` and `to`: passes unless both are calendar dates and `from` is later (the format code
 * reports a malformed value). `YYYY-MM-DD` strings compare as dates.
 */
export function IsDateRangeOrdered(): PropertyDecorator {
  return (target, propertyName) =>
    registerDecorator({
      name: 'dateRangeOrder',
      target: target.constructor,
      propertyName: propertyName as string,
      validator: {
        validate: (_value: unknown, { object }: ValidationArguments) => {
          const { from, to } = object as { from?: unknown; to?: unknown };
          return !(isCalendarDate(from) && isCalendarDate(to)) || from! <= to!;
        },
      },
    });
}
