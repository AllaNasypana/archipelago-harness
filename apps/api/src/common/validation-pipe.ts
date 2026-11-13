import {
  ValidationPipe,
  type ArgumentMetadata,
  type ValidationError,
} from '@nestjs/common';
import { ApiErrorException } from './api-error.js';

const toSnakeCase = (key: string): string =>
  key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

function collectFieldErrors(
  errors: ValidationError[],
  parentPath: string,
  into: Record<string, string[]>,
): void {
  for (const { property, constraints, children } of errors) {
    if (!property) continue;
    const path = parentPath ? `${parentPath}.${property}` : property;
    if (constraints) into[path] = Object.keys(constraints).map(toSnakeCase);
    if (children?.length) collectFieldErrors(children, path, into);
  }
}

const isPlainBody = (value: unknown): boolean =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A body that is not an object (`[]`, `null`, a primitive) is refused before class-validator runs. */
class ApiValidationPipe extends ValidationPipe {
  override async transform(value: unknown, metadata: ArgumentMetadata) {
    if (
      metadata.type === 'body' &&
      value !== undefined &&
      !isPlainBody(value)
    ) {
      throw new ApiErrorException(400, 'validation_failed');
    }
    return super.transform(value, metadata);
  }
}

/** Every option is explicit; library defaults are not a policy (ADR-008, AGENTS.md §5). */
export function createValidationPipe(): ValidationPipe {
  return new ApiValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    forbidUnknownValues: true,
    transform: true,
    transformOptions: { enableImplicitConversion: false },
    stopAtFirstError: false,
    validationError: { target: false, value: false },
    exceptionFactory: (errors) => {
      const fieldErrors: Record<string, string[]> = {};
      collectFieldErrors(errors, '', fieldErrors);
      return new ApiErrorException(
        400,
        'validation_failed',
        Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
      );
    },
  });
}
