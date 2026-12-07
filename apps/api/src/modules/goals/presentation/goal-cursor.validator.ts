import { registerDecorator } from 'class-validator';
import { parseGoalCursor } from '../application/goal-cursor.js';

/** Registered as `invalidCursor`, so the `fieldErrors` code is `invalid_cursor` (ADR-013). */
export function IsGoalCursor(): PropertyDecorator {
  return (target, propertyName) =>
    registerDecorator({
      name: 'invalidCursor',
      target: target.constructor,
      propertyName: propertyName as string,
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && parseGoalCursor(value) !== null,
      },
    });
}
