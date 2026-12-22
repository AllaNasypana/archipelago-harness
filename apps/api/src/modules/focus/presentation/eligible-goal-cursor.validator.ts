import { registerDecorator } from 'class-validator';
import { parseEligibleGoalCursor } from '../application/eligible-goal-cursor.js';

/** Registered as `invalidCursor`, so the `fieldErrors` code is `invalid_cursor` (ADR-013). */
export function IsEligibleGoalCursor(): PropertyDecorator {
  return (target, propertyName) =>
    registerDecorator({
      name: 'invalidCursor',
      target: target.constructor,
      propertyName: propertyName as string,
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && parseEligibleGoalCursor(value) !== null,
      },
    });
}
