import { registerDecorator } from 'class-validator';

/** Every `\p{Cc}` except tab, LF and CR (D-02-12). */
const FORBIDDEN_CONTROL_CHARACTER = /(?![\t\n\r])\p{Cc}/u;

/** Registered as `controlCharacters`, so the `fieldErrors` code is `control_characters`. */
export function NoControlCharactersExceptTabAndLineBreaks(): PropertyDecorator {
  return (target, propertyName) =>
    registerDecorator({
      name: 'controlCharacters',
      target: target.constructor,
      propertyName: propertyName as string,
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && !FORBIDDEN_CONTROL_CHARACTER.test(value),
      },
    });
}
