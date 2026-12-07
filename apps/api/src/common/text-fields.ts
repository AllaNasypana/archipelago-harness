import { registerDecorator } from 'class-validator';

/** `""` after trimming is no description (PRJ-BR-010, D-03-06). */
export const trimToNull = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
};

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
