import { registerDecorator } from 'class-validator';
import { parseProjectCursor } from '../application/project-cursor.js';

/** Registered as `invalidCursor`, so the `fieldErrors` code is `invalid_cursor` (ADR-013). */
export function IsProjectCursor(): PropertyDecorator {
  return (target, propertyName) =>
    registerDecorator({
      name: 'invalidCursor',
      target: target.constructor,
      propertyName: propertyName as string,
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && parseProjectCursor(value) !== null,
      },
    });
}
