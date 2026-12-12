import { registerDecorator } from 'class-validator';
import { parseProgressEventCursor } from '../application/progress-event-cursor.js';

/** Registered as `invalidCursor`, so the `fieldErrors` code is `invalid_cursor` (ADR-013). */
export function IsProgressEventCursor(): PropertyDecorator {
  return (target, propertyName) =>
    registerDecorator({
      name: 'invalidCursor',
      target: target.constructor,
      propertyName: propertyName as string,
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && parseProgressEventCursor(value) !== null,
      },
    });
}
