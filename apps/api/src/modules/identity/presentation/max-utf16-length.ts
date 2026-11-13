import { registerDecorator, type ValidationOptions } from 'class-validator';

/**
 * Transport bound on `string.length` (UTF-16 units). class-validator's `MaxLength` counts code
 * points, so a surrogate pair would slip past it. Reported as the code `max_length`.
 */
export function MaxUtf16Length(
  max: number,
  options?: ValidationOptions,
): PropertyDecorator {
  return (target, propertyName) =>
    registerDecorator({
      name: 'maxLength',
      target: target.constructor,
      propertyName: propertyName as string,
      constraints: [max],
      options,
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && value.length <= max,
      },
    });
}
