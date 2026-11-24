import { Logger } from '@nestjs/common';
import { vi } from 'vitest';
import { ApiErrorException } from '../../common/api-error.js';
import {
  EmailAlreadyRegisteredError,
  ThrottledError,
  clientKeyFrom,
} from '../../modules/identity/contracts/index.js';
import type { RegisterAccount } from './register-account.js';
import { RegistrationController } from './registration.controller.js';

const BODY = {
  fullName: 'Ada Lovelace',
  email: 'ada@example.com',
  password: 'Abcdef1!',
  passwordConfirmation: 'Abcdef1!',
  acceptTerms: true as const,
  timeZone: 'Europe/Kyiv' as unknown,
  locale: 'uk' as unknown,
};
const CREDENTIALS = {
  accessToken: 'access',
  accessTokenExpiresAt: new Date('2026-03-10T12:15:00.000Z'),
  refreshToken: 'refresh',
  sessionExpiresAt: new Date('2026-04-09T12:00:00.000Z'),
};

function controllerWith(execute: RegisterAccount['execute']) {
  const spy = vi.fn(execute);
  const controller = new RegistrationController({
    execute: spy,
  } as unknown as RegisterAccount);
  return { controller, execute: spy };
}

const succeeds = () =>
  Promise.resolve({ userId: 'user-1', credentials: CREDENTIALS });

async function rejection(attempt: Promise<unknown>): Promise<unknown> {
  return attempt.then(
    () => {
      throw new Error('expected a rejection');
    },
    (caught: unknown) => caught,
  );
}

describe('RegistrationController.register', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('passes the body fields and the client key on, without the confirmation (AC-1, AC-4)', async () => {
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const { controller, execute } = controllerWith(succeeds);

    await controller.register(BODY, '203.0.113.7');

    expect(execute).toHaveBeenCalledExactlyOnceWith({
      fullName: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Abcdef1!',
      timeZone: 'Europe/Kyiv',
      locale: 'uk',
      clientKey: clientKeyFrom('203.0.113.7'),
    });
  });

  it('uses the shared unknown bucket when the header is missing (AC-4)', async () => {
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const { controller, execute } = controllerWith(succeeds);

    await controller.register(BODY, undefined);

    expect(execute.mock.calls[0]![0].clientKey).toBe(clientKeyFrom(undefined));
  });

  it('returns the four credentials with dates as ISO strings and logs one line with exactly { userId } (AC-1)', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const { controller } = controllerWith(succeeds);

    await expect(controller.register(BODY, '203.0.113.7')).resolves.toEqual({
      accessToken: 'access',
      accessTokenExpiresAt: '2026-03-10T12:15:00.000Z',
      refreshToken: 'refresh',
      sessionExpiresAt: '2026-04-09T12:00:00.000Z',
    });
    expect(log).toHaveBeenCalledExactlyOnceWith('user registered', {
      userId: 'user-1',
    });
  });

  it('maps EmailAlreadyRegisteredError to 409 email_already_registered without fieldErrors or a log line (AC-3)', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    const { controller } = controllerWith(() =>
      Promise.reject(new EmailAlreadyRegisteredError()),
    );

    const error = await rejection(controller.register(BODY, '203.0.113.7'));

    expect(error).toBeInstanceOf(ApiErrorException);
    expect((error as ApiErrorException).getStatus()).toBe(409);
    expect((error as ApiErrorException).getResponse()).toEqual({
      code: 'email_already_registered',
    });
    expect(log).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('maps ThrottledError to 429 rate_limited with Retry-After and one warn line (AC-4)', async () => {
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    const { controller } = controllerWith(() =>
      Promise.reject(new ThrottledError('client', 11, 29)),
    );

    const error = await rejection(controller.register(BODY, '203.0.113.7'));

    expect(error).toBeInstanceOf(ApiErrorException);
    expect((error as ApiErrorException).getStatus()).toBe(429);
    expect((error as ApiErrorException).getResponse()).toEqual({
      code: 'rate_limited',
    });
    expect((error as ApiErrorException).headers).toEqual({
      'Retry-After': '29',
    });
    expect(warn).toHaveBeenCalledExactlyOnceWith('registration throttled', {
      scope: 'client',
      failureCount: 11,
      retryAfterSeconds: 29,
    });
  });

  it('rethrows any other error unchanged and logs nothing (AC-5)', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const failure = new Error('database down');
    const { controller } = controllerWith(() => Promise.reject(failure));

    expect(await rejection(controller.register(BODY, '203.0.113.7'))).toBe(
      failure,
    );
    expect(log).not.toHaveBeenCalled();
  });
});
