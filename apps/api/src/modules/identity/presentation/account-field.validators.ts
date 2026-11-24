import { registerDecorator, type ValidationArguments } from 'class-validator';
import { hasControlCharacter } from '../domain/full-name.js';
import { isEmailAddress } from '../domain/email.js';
import { meetsPasswordPolicy } from '../domain/password-policy.js';

/** Each registers under the constraint name whose snake case is the `fieldErrors` code. */
function stringRule(
  name: string,
  accepts: (value: string, args: ValidationArguments) => boolean,
): () => PropertyDecorator {
  return () => (target, propertyName) =>
    registerDecorator({
      name,
      target: target.constructor,
      propertyName: propertyName as string,
      validator: {
        validate: (value: unknown, args: ValidationArguments) =>
          typeof value === 'string' && accepts(value, args),
      },
    });
}

/** BR-006: no Unicode `Cc` in a Full Name. */
export const NoControlCharacters = stringRule(
  'controlCharacters',
  (value) => !hasControlCharacter(value),
);

/** D-01-11: the WHATWG email pattern. Named `isEmail` so the code is `is_email`. */
export const IsEmailAddress = stringRule('isEmail', isEmailAddress);

/** BR-002: one code for any missing character class. */
export const MeetsPasswordPolicy = stringRule(
  'passwordPolicy',
  meetsPasswordPolicy,
);

/** A4: exact `===` against the raw `password`, even when `password` itself is invalid. */
export const MatchesPassword = stringRule(
  'matchesPassword',
  (value, args) => value === (args.object as { password?: unknown }).password,
);
