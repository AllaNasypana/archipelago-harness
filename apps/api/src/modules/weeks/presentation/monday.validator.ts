import { registerDecorator } from 'class-validator';
import { isCalendarDate } from '../../../common/calendar-date.validator.js';
import { isMonday } from '../domain/week.js';

/** `0001-01-01` is the first Monday of the years the planning read accepts. */
export const FIRST_WEEK_START = '0001-01-01';

/** `9999-12-20` is the last Monday whose Sunday still fits `YYYY-MM-DD` (ADR-006). */
export const LAST_WEEK_START = '9999-12-20';

/**
 * Registered as `monday`, so the `fieldErrors` code is `monday`. A value that is not a string, not
 * a calendar date or above `max` (`YYYY-MM-DD`, inclusive) passes: `calendar_date` reports it
 * alone.
 */
export function IsMonday(options: { max: string }): PropertyDecorator {
  return (target, propertyName) =>
    registerDecorator({
      name: 'monday',
      target: target.constructor,
      propertyName: propertyName as string,
      validator: {
        validate: (value: unknown) =>
          typeof value !== 'string' ||
          value > options.max ||
          !isCalendarDate(value) ||
          isMonday(value),
      },
    });
}
