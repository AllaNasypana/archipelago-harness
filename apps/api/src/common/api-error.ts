import { HttpException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';

/** The error body of every non-2xx response (ADR-008). */
export interface ApiError {
  code: string;
  fieldErrors?: Record<string, string[]>;
}

@ApiSchema({ name: 'ApiError' })
export class ApiErrorBody implements ApiError {
  @ApiProperty({ example: 'validation_failed' })
  code!: string;

  @ApiPropertyOptional({
    type: 'object',
    additionalProperties: { type: 'array', items: { type: 'string' } },
  })
  fieldErrors?: Record<string, string[]>;
}

/** The response of this exception is the `ApiError` body itself; `headers` are added to the response. */
export class ApiErrorException extends HttpException {
  constructor(
    status: number,
    code: string,
    fieldErrors?: Record<string, string[]>,
    readonly headers?: Readonly<Record<string, string>>,
  ) {
    super(
      { code, ...(fieldErrors ? { fieldErrors } : {}) } satisfies ApiError,
      status,
    );
  }
}
