import { Logger } from '@nestjs/common';
import { vi } from 'vitest';
import { ApiErrorException } from '../../../common/api-error.js';
import type { GetAccount } from '../application/get-account.js';
import type { RequestVerificationEmail } from '../application/request-verification-email.js';
import {
  EmailAlreadyVerifiedError,
  SessionInvalidError,
  ThrottledError,
  VerificationEmailCooldownError,
} from '../domain/errors.js';
import { AccountController } from './account.controller.js';

const principal = { userId: 'user-1', sessionId: 'session-1' };

function controllerWith(execute: GetAccount['execute']) {
  const spy = vi.fn(execute);
  const getAccount = { execute: spy } as unknown as GetAccount;
  return {
    controller: new AccountController(
      getAccount,
      {} as unknown as RequestVerificationEmail,
    ),
    execute: spy,
  };
}

function resendControllerWith(execute: RequestVerificationEmail['execute']) {
  const spy = vi.fn(execute);
  const controller = new AccountController(
    {} as unknown as GetAccount,
    { execute: spy } as unknown as RequestVerificationEmail,
  );
  return { controller, execute: spy };
}

async function rejection(attempt: Promise<unknown>): Promise<unknown> {
  return attempt.then(
    () => {
      throw new Error('expected a rejection');
    },
    (caught: unknown) => caught,
  );
}

describe('AccountController', () => {
  it('passes principal.userId to the use case and returns the view (AC-4, AC-6)', async () => {
    const view = {
      fullName: 'Ада',
      email: 'a@example.com',
      emailVerified: true,
    };
    const { controller, execute } = controllerWith(() => Promise.resolve(view));

    await expect(controller.getAccount(principal)).resolves.toEqual(view);
    expect(execute).toHaveBeenCalledExactlyOnceWith('user-1');
  });

  it('maps SessionInvalidError to 401 session_invalid (AC-6)', async () => {
    const { controller } = controllerWith(() =>
      Promise.reject(new SessionInvalidError()),
    );

    const error: unknown = await controller
      .getAccount(principal)
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiErrorException);
    expect((error as ApiErrorException).getStatus()).toBe(401);
    expect((error as ApiErrorException).getResponse()).toEqual({
      code: 'session_invalid',
    });
  });

  it('rethrows any other error unchanged (AC-6)', async () => {
    const failure = new Error('database down');
    const { controller } = controllerWith(() => Promise.reject(failure));

    await expect(controller.getAccount(principal)).rejects.toBe(failure);
  });
});

describe('AccountController.requestVerificationEmail (US-01-14-api AC-1 to AC-5)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ['an IPv4 address', '203.0.113.7', '203.0.113.7'],
    ['no header', undefined, 'unknown'],
    [
      'an IPv6 address, reduced to its /64',
      '2001:db8:1:2:3:4:5:6',
      '2001:0db8:0001:0002::/64',
    ],
  ])(
    'passes principal.userId, the client key for %s and body.locale to the use case, and logs { userId } (AC-1, AC-3)',
    async (_name, header, clientKey) => {
      const log = vi
        .spyOn(Logger.prototype, 'log')
        .mockImplementation(() => {});
      const { controller, execute } = resendControllerWith(() =>
        Promise.resolve(),
      );

      await expect(
        controller.requestVerificationEmail(
          principal,
          { locale: 'uk' },
          header,
        ),
      ).resolves.toBeUndefined();

      expect(execute).toHaveBeenCalledExactlyOnceWith({
        userId: 'user-1',
        clientKey,
        locale: 'uk',
      });
      expect(log).toHaveBeenCalledExactlyOnceWith(
        'verification email requested',
        { userId: 'user-1' },
      );
    },
  );

  it('maps SessionInvalidError to 401 session_invalid (AC-4)', async () => {
    const { controller } = resendControllerWith(() =>
      Promise.reject(new SessionInvalidError()),
    );

    const error = await rejection(
      controller.requestVerificationEmail(principal, {}, undefined),
    );

    expect(error).toBeInstanceOf(ApiErrorException);
    expect((error as ApiErrorException).getStatus()).toBe(401);
    expect((error as ApiErrorException).getResponse()).toEqual({
      code: 'session_invalid',
    });
  });

  it('maps EmailAlreadyVerifiedError to 409 email_already_verified and logs nothing (AC-5)', async () => {
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const { controller } = resendControllerWith(() =>
      Promise.reject(new EmailAlreadyVerifiedError()),
    );

    const error = await rejection(
      controller.requestVerificationEmail(principal, {}, undefined),
    );

    expect(error).toBeInstanceOf(ApiErrorException);
    expect((error as ApiErrorException).getStatus()).toBe(409);
    expect((error as ApiErrorException).getResponse()).toEqual({
      code: 'email_already_verified',
    });
    expect(warn).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });

  it('maps a cooldown refusal to 429 rate_limited with Retry-After and writes no warn line (AC-2)', async () => {
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    const { controller } = resendControllerWith(() =>
      Promise.reject(new VerificationEmailCooldownError(7)),
    );

    const error = await rejection(
      controller.requestVerificationEmail(principal, {}, undefined),
    );

    expect(error).toBeInstanceOf(ApiErrorException);
    expect((error as ApiErrorException).getStatus()).toBe(429);
    expect((error as ApiErrorException).getResponse()).toEqual({
      code: 'rate_limited',
    });
    expect((error as ApiErrorException).headers).toEqual({
      'Retry-After': '7',
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it('maps ThrottledError to 429 with Retry-After and one warn line with the four fields only (AC-3)', async () => {
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    const { controller } = resendControllerWith(() =>
      Promise.reject(new ThrottledError('account', 6, 900)),
    );

    const error = await rejection(
      controller.requestVerificationEmail(principal, {}, '203.0.113.7'),
    );

    expect(error).toBeInstanceOf(ApiErrorException);
    expect((error as ApiErrorException).getStatus()).toBe(429);
    expect((error as ApiErrorException).getResponse()).toEqual({
      code: 'rate_limited',
    });
    expect((error as ApiErrorException).headers).toEqual({
      'Retry-After': '900',
    });
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      'verification resend throttled',
      {
        userId: 'user-1',
        scope: 'account',
        failureCount: 6,
        retryAfterSeconds: 900,
      },
    );
  });

  it('rethrows any other error unchanged (AC-4)', async () => {
    const failure = new Error('database down');
    const { controller } = resendControllerWith(() => Promise.reject(failure));

    await expect(
      controller.requestVerificationEmail(principal, {}, undefined),
    ).rejects.toBe(failure);
  });
});
