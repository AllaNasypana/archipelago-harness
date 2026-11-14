import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiErrorException, type ApiError } from './api-error.js';
import { describeError } from './error-description.js';

const CODE_BY_STATUS: Readonly<Record<number, string>> = {
  400: 'validation_failed',
  404: 'route_not_found',
  413: 'payload_too_large',
  415: 'unsupported_media_type',
};

/** Status of an `HttpException` or of an HTTP-stack error (body-parser) that carries one. */
function clientErrorStatus(exception: unknown): number | null {
  const status =
    exception instanceof HttpException
      ? exception.getStatus()
      : ((exception as { status?: unknown; statusCode?: unknown } | null)
          ?.status ??
        (exception as { statusCode?: unknown } | null)?.statusCode);
  return typeof status === 'number' &&
    Number.isInteger(status) &&
    status >= 400 &&
    status <= 499
    ? status
    : null;
}

/** Renders every error as `ApiError` (ADR-008); only a 500 is logged, by class and code. */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof ApiErrorException) {
      for (const [name, value] of Object.entries(exception.headers ?? {})) {
        response.setHeader(name, value);
      }
      response
        .status(exception.getStatus())
        .json(exception.getResponse() as ApiError);
      return;
    }

    const status = clientErrorStatus(exception);
    if (status !== null) {
      response.status(status).json({
        code: CODE_BY_STATUS[status] ?? 'request_rejected',
      } satisfies ApiError);
      return;
    }

    this.logger.error('request failed', describeError(exception));
    response.status(500).json({ code: 'internal_error' } satisfies ApiError);
  }
}
