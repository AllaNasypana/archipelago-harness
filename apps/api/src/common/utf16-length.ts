import { registerDecorator, type ValidationOptions } from 'class-validator';

function utf16Length(
  name: 'minLength' | 'maxLength',
  bound: number,
  withinBound: (length: number) => boolean,
  options?: ValidationOptions,
): PropertyDecorator {
  return (target, propertyName) =>
    registerDecorator({
      name,
      target: target.constructor,
      propertyName: propertyName as string,
      constraints: [bound],
      options,
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && withinBound(value.length),
      },
    });
}

/**
 * Transport bound on `string.length` (UTF-16 units). class-validator's `MinLength` counts code
 * points, so a surrogate pair would be miscounted. Reported as the code `min_length`.
 */
export function MinUtf16Length(
  min: number,
  options?: ValidationOptions,
): PropertyDecorator {
  return utf16Length('minLength', min, (length) => length >= min, options);
}

/** Upper bound on `string.length` (UTF-16 units), reported as `max_length`; see `MinUtf16Length`. */
export function MaxUtf16Length(
  max: number,
  options?: ValidationOptions,
): PropertyDecorator {
  return utf16Length('maxLength', max, (length) => length <= max, options);
}
