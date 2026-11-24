import {
  BadRequestException,
  ConsoleLogger,
  Logger,
  NotFoundException,
  type ArgumentsHost,
} from '@nestjs/common';
import { ApiErrorException } from './api-error.js';
import { ApiExceptionFilter } from './api-exception.filter.js';

const sink = {
  log: vi.fn(),
  error: vi.fn(),
  warn: vi.fn(),
  debug: vi.fn(),
  verbose: vi.fn(),
  fatal: vi.fn(),
};
const loggedCalls = () =>
  Object.values(sink).reduce((n, fn) => n + fn.mock.calls.length, 0);

function run(exception: unknown) {
  const response = { status: vi.fn(), json: vi.fn(), setHeader: vi.fn() };
  response.status.mockReturnValue(response);
  const host = {
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;

  new ApiExceptionFilter().catch(exception, host);

  return {
    headers: response.setHeader.mock.calls as [string, string][],
    headersSetBeforeBody:
      response.setHeader.mock.invocationCallOrder.length > 0 &&
      Math.max(...response.setHeader.mock.invocationCallOrder) <
        (response.json.mock.invocationCallOrder[0] ?? 0),
    status: response.status.mock.calls[0]?.[0] as number | undefined,
    body: response.json.mock.calls[0]?.[0] as
      Record<string, unknown> | undefined,
  };
}

const httpError = (status: number, key: 'status' | 'statusCode' = 'status') =>
  Object.assign(new Error('raw body-parser text with a@b.test'), {
    [key]: status,
  });

describe('ApiExceptionFilter', () => {
  beforeEach(() => {
    for (const fn of Object.values(sink)) fn.mockClear();
    Logger.overrideLogger(sink);
  });

  afterAll(() => {
    Logger.overrideLogger(new ConsoleLogger());
  });

  it('renders an ApiErrorException as it is (AC-2, AC-6)', () => {
    const { status, body } = run(
      new ApiErrorException(401, 'invalid_credentials'),
    );

    expect(status).toBe(401);
    expect(body).toEqual({ code: 'invalid_credentials' });
  });

  it('sets the response headers of an ApiErrorException before it writes the body (AC-1)', () => {
    const { status, body, headers, headersSetBeforeBody } = run(
      new ApiErrorException(429, 'rate_limited', undefined, {
        'Retry-After': '30',
      }),
    );

    expect(status).toBe(429);
    expect(body).toEqual({ code: 'rate_limited' });
    expect(headers).toEqual([['Retry-After', '30']]);
    expect(headersSetBeforeBody).toBe(true);
    expect(loggedCalls()).toBe(0);
    expect(
      run(new ApiErrorException(401, 'invalid_credentials')).headers,
    ).toEqual([]);
  });

  it('sets every header it is given (AC-1)', () => {
    const { headers } = run(
      new ApiErrorException(429, 'rate_limited', undefined, {
        'Retry-After': '1',
        'X-Other': 'a',
      }),
    );

    expect(headers).toEqual([
      ['Retry-After', '1'],
      ['X-Other', 'a'],
    ]);
  });

  it('keeps the fieldErrors of an ApiErrorException (AC-6)', () => {
    const { status, body } = run(
      new ApiErrorException(400, 'validation_failed', { email: ['is_string'] }),
    );

    expect(status).toBe(400);
    expect(body).toEqual({
      code: 'validation_failed',
      fieldErrors: { email: ['is_string'] },
    });
  });

  it.each([
    ['NotFoundException', 404, 'route_not_found', new NotFoundException()],
    [
      'BadRequestException',
      400,
      'validation_failed',
      new BadRequestException('x'),
    ],
    ['a body-parser 400 (status)', 400, 'validation_failed', httpError(400)],
    ['a body-parser 413 (status)', 413, 'payload_too_large', httpError(413)],
    [
      'a body-parser 413 (statusCode)',
      413,
      'payload_too_large',
      httpError(413, 'statusCode'),
    ],
    ['a body-parser 415', 415, 'unsupported_media_type', httpError(415)],
    ['any other 4xx', 405, 'request_rejected', httpError(405)],
    ['the 499 edge of the range', 499, 'request_rejected', httpError(499)],
  ])(
    'maps %s to %i %s without logging it (AC-6)',
    (_name, status, code, error) => {
      const result = run(error);

      expect(result.status).toBe(status);
      expect(result.body).toEqual({ code });
      expect(loggedCalls()).toBe(0);
    },
  );

  it('renders anything else as 500 internal_error (AC-5)', () => {
    const { status, body } = run(new Error('S3cret-pw bob@x.test'));

    expect(status).toBe(500);
    expect(body).toEqual({ code: 'internal_error' });
  });

  it('treats a 5xx status on a plain error as 500 internal_error (AC-5)', () => {
    const { status, body } = run(httpError(503));

    expect(status).toBe(500);
    expect(body).toEqual({ code: 'internal_error' });
  });

  it('logs a 500 once with the error class and code only (AC-5, ADR-007)', () => {
    run(new Error('S3cret-pw bob@x.test'));

    expect(sink.error).toHaveBeenCalledTimes(1);
    expect(loggedCalls()).toBe(1);
    const fields = sink.error.mock.calls[0]!.slice(1).find(
      (argument: unknown) => typeof argument === 'object' && argument !== null,
    );
    expect(fields).toMatchObject({ errorClass: 'Error', errorCode: 'UNKNOWN' });
    const everything = JSON.stringify(sink.error.mock.calls);
    expect(everything).not.toContain('S3cret-pw');
    expect(everything).not.toContain('bob@x.test');
  });

  it('never puts message, statusCode or the raw error text in a body (AC-5, ADR-008)', () => {
    for (const error of [
      new Error('leak a@b.test'),
      httpError(413),
      new NotFoundException('leak'),
    ]) {
      const { body } = run(error);

      expect(Object.keys(body ?? {})).toEqual(['code']);
      expect(JSON.stringify(body)).not.toContain('leak');
    }
  });
});
