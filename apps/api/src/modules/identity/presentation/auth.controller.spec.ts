import { Logger } from '@nestjs/common';
import { vi } from 'vitest';
import { ApiErrorException } from '../../../common/api-error.js';
import type { RefreshSession } from '../application/refresh-session.js';
import type { SignIn } from '../application/sign-in.js';
import type { RequestPasswordReset } from '../application/request-password-reset.js';
import type { SignOut } from '../application/sign-out.js';
import type { ConfirmPasswordReset } from '../application/confirm-password-reset.js';
import type { VerifyEmail } from '../application/verify-email.js';
import {
  SessionExpiredError,
  PasswordResetCooldownError,
  SessionInvalidError,
  ThrottledError,
  PasswordResetLinkExpiredError,
  PasswordResetLinkInvalidError,
  VerificationLinkExpiredError,
  VerificationLinkInvalidError,
} from '../domain/errors.js';
import { AuthController } from './auth.controller.js';
import { clientKeyFrom } from './client-key.js';

const noConfirm = {} as unknown as ConfirmPasswordReset;

/**
 * `ConfirmPasswordReset` becomes the 6th constructor parameter in IMPLEMENTATION (US-01-10-api
 * plan #10); until then the extra argument is ignored. `RequestPasswordReset` becomes the 5th constructor parameter in IMPLEMENTATION (US-01-09-api
 * plan #18); until then the spread is cast so the helpers already pass it.
 */
const controllerOf = (...args: unknown[]) =>
  new AuthController(...(args as ConstructorParameters<typeof AuthController>));

function controllerWith(execute: RefreshSession['execute']) {
  const spy = vi.fn(execute);
  const controller = controllerOf(
    {} as unknown as SignIn,
    { execute: spy } as unknown as RefreshSession,
    {} as unknown as SignOut,
    {} as unknown as VerifyEmail,
    {} as unknown as RequestPasswordReset,
    noConfirm,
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

describe('AuthController.refresh', () => {
  it('passes the refresh token to the use case and maps dates to ISO strings (AC-1)', async () => {
    const { controller, execute } = controllerWith(() =>
      Promise.resolve({
        accessToken: 'access',
        accessTokenExpiresAt: new Date('2026-03-10T12:15:00.000Z'),
        refreshToken: 'next',
        sessionExpiresAt: new Date('2026-04-09T12:00:00.000Z'),
      }),
    );

    await expect(controller.refresh({ refreshToken: 'sent' })).resolves.toEqual(
      {
        accessToken: 'access',
        accessTokenExpiresAt: '2026-03-10T12:15:00.000Z',
        refreshToken: 'next',
        sessionExpiresAt: '2026-04-09T12:00:00.000Z',
      },
    );
    expect(execute).toHaveBeenCalledExactlyOnceWith({ refreshToken: 'sent' });
  });

  it('maps SessionExpiredError to 401 session_expired (AC-3, AC-4)', async () => {
    const { controller } = controllerWith(() =>
      Promise.reject(new SessionExpiredError()),
    );

    const error = await rejection(controller.refresh({ refreshToken: 'x' }));

    expect(error).toBeInstanceOf(ApiErrorException);
    expect((error as ApiErrorException).getStatus()).toBe(401);
    expect((error as ApiErrorException).getResponse()).toEqual({
      code: 'session_expired',
    });
  });

  it('maps SessionInvalidError to 401 session_invalid (AC-5)', async () => {
    const { controller } = controllerWith(() =>
      Promise.reject(new SessionInvalidError()),
    );

    const error = await rejection(controller.refresh({ refreshToken: 'x' }));

    expect(error).toBeInstanceOf(ApiErrorException);
    expect((error as ApiErrorException).getStatus()).toBe(401);
    expect((error as ApiErrorException).getResponse()).toEqual({
      code: 'session_invalid',
    });
  });

  it('rethrows any other error unchanged (AC-5, F5)', async () => {
    const failure = new Error('database down');
    const { controller } = controllerWith(() => Promise.reject(failure));

    expect(await rejection(controller.refresh({ refreshToken: 'x' }))).toBe(
      failure,
    );
  });
});

function signOutController(execute: SignOut['execute']) {
  const spy = vi.fn(execute);
  const controller = controllerOf(
    {} as unknown as SignIn,
    {} as unknown as RefreshSession,
    { execute: spy } as unknown as SignOut,
    {} as unknown as VerifyEmail,
    {} as unknown as RequestPasswordReset,
    noConfirm,
  );
  return { controller, execute: spy };
}

describe('AuthController.signOut', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('passes the refresh token on and logs one line with exactly { userId } when a session was revoked (AC-6)', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const { controller, execute } = signOutController(() =>
      Promise.resolve({ userId: 'user-1' }),
    );

    await expect(
      controller.signOut({ refreshToken: 'sent' }),
    ).resolves.toBeUndefined();

    expect(execute).toHaveBeenCalledExactlyOnceWith({ refreshToken: 'sent' });
    expect(log).toHaveBeenCalledExactlyOnceWith('session signed out', {
      userId: 'user-1',
    });
  });

  it('resolves with nothing and writes no log line when nothing changed (AC-6)', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const { controller } = signOutController(() => Promise.resolve(null));

    await expect(
      controller.signOut({ refreshToken: 'sent' }),
    ).resolves.toBeUndefined();

    expect(log).not.toHaveBeenCalled();
  });

  it('rethrows a use case failure unchanged and logs nothing (AC-6)', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const failure = new Error('database down');
    const { controller } = signOutController(() => Promise.reject(failure));

    expect(await rejection(controller.signOut({ refreshToken: 'x' }))).toBe(
      failure,
    );
    expect(log).not.toHaveBeenCalled();
  });
});

function verifyEmailController(execute: VerifyEmail['execute']) {
  const spy = vi.fn(execute);
  const controller = controllerOf(
    {} as unknown as SignIn,
    {} as unknown as RefreshSession,
    {} as unknown as SignOut,
    { execute: spy } as unknown as VerifyEmail,
    {} as unknown as RequestPasswordReset,
    noConfirm,
  );
  return { controller, execute: spy };
}

describe('AuthController.verifyEmail', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('passes the token on and logs one line with exactly { userId } on success (AC-4)', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const { controller, execute } = verifyEmailController(() =>
      Promise.resolve({ userId: 'user-1' }),
    );

    await expect(
      controller.verifyEmail({ token: 'sent-token' }),
    ).resolves.toBeUndefined();

    expect(execute).toHaveBeenCalledExactlyOnceWith({ token: 'sent-token' });
    expect(log).toHaveBeenCalledExactlyOnceWith('email verified', {
      userId: 'user-1',
    });
  });

  it('maps VerificationLinkExpiredError to 422 verification_link_expired and logs nothing (AC-5)', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const { controller } = verifyEmailController(() =>
      Promise.reject(new VerificationLinkExpiredError()),
    );

    const error = await rejection(controller.verifyEmail({ token: 'x' }));

    expect(error).toBeInstanceOf(ApiErrorException);
    expect((error as ApiErrorException).getStatus()).toBe(422);
    expect((error as ApiErrorException).getResponse()).toEqual({
      code: 'verification_link_expired',
    });
    expect(log).not.toHaveBeenCalled();
  });

  it('maps VerificationLinkInvalidError to 422 verification_link_invalid and logs nothing (AC-5)', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const { controller } = verifyEmailController(() =>
      Promise.reject(new VerificationLinkInvalidError()),
    );

    const error = await rejection(controller.verifyEmail({ token: 'x' }));

    expect(error).toBeInstanceOf(ApiErrorException);
    expect((error as ApiErrorException).getStatus()).toBe(422);
    expect((error as ApiErrorException).getResponse()).toEqual({
      code: 'verification_link_invalid',
    });
    expect(log).not.toHaveBeenCalled();
  });

  it('rethrows any other error unchanged (AC-5)', async () => {
    const failure = new Error('database down');
    const { controller } = verifyEmailController(() => Promise.reject(failure));

    expect(await rejection(controller.verifyEmail({ token: 'x' }))).toBe(
      failure,
    );
  });
});

function passwordResetController(execute: RequestPasswordReset['execute']) {
  const spy = vi.fn(execute);
  const controller = controllerOf(
    {} as unknown as SignIn,
    {} as unknown as RefreshSession,
    {} as unknown as SignOut,
    {} as unknown as VerifyEmail,
    { execute: spy } as unknown as RequestPasswordReset,
    noConfirm,
  );
  return { controller, execute: spy };
}

describe('AuthController.requestPasswordReset (US-01-09-api AC-1, AC-5, AC-6)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const silence = () => ({
    log: vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {}),
    warn: vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {}),
  });

  it('resolves with nothing, passes the email, the client key and the locale on, and writes no log line (AC-1)', async () => {
    const { log, warn } = silence();
    const { controller, execute } = passwordResetController(() =>
      Promise.resolve(),
    );

    await expect(
      controller.requestPasswordReset(
        { email: 'ada@example.com', locale: 'uk' },
        '203.0.113.7',
      ),
    ).resolves.toBeUndefined();

    expect(execute).toHaveBeenCalledExactlyOnceWith({
      email: 'ada@example.com',
      clientKey: clientKeyFrom('203.0.113.7'),
      locale: 'uk',
    });
    expect(log).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('shares the unknown client bucket when the X-Client-Ip header is missing (AC-1, D-01-16)', async () => {
    silence();
    const { controller, execute } = passwordResetController(() =>
      Promise.resolve(),
    );

    await controller.requestPasswordReset({ email: 'ada@example.com' });

    expect(execute).toHaveBeenCalledExactlyOnceWith({
      email: 'ada@example.com',
      clientKey: 'unknown',
      locale: undefined,
    });
  });

  it('maps PasswordResetCooldownError to 429 rate_limited with Retry-After and logs nothing (AC-5)', async () => {
    const { log, warn } = silence();
    const { controller } = passwordResetController(() =>
      Promise.reject(new PasswordResetCooldownError(7)),
    );

    const error = await rejection(
      controller.requestPasswordReset({ email: 'ada@example.com' }, '1.2.3.4'),
    );

    expect(error).toBeInstanceOf(ApiErrorException);
    expect((error as ApiErrorException).getStatus()).toBe(429);
    expect((error as ApiErrorException).getResponse()).toEqual({
      code: 'rate_limited',
    });
    expect((error as ApiErrorException).headers).toEqual({
      'Retry-After': '7',
    });
    expect(log).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('maps ThrottledError to 429 with Retry-After and one warn line with scope, failureCount and retryAfterSeconds only (AC-6, ADR-007)', async () => {
    const { warn } = silence();
    const { controller } = passwordResetController(() =>
      Promise.reject(new ThrottledError('account', 6, 900)),
    );

    const error = await rejection(
      controller.requestPasswordReset({ email: 'ada@example.com' }, '1.2.3.4'),
    );

    expect(error).toBeInstanceOf(ApiErrorException);
    expect((error as ApiErrorException).getStatus()).toBe(429);
    expect((error as ApiErrorException).getResponse()).toEqual({
      code: 'rate_limited',
    });
    expect((error as ApiErrorException).headers).toEqual({
      'Retry-After': '900',
    });
    expect(warn).toHaveBeenCalledExactlyOnceWith('password reset throttled', {
      scope: 'account',
      failureCount: 6,
      retryAfterSeconds: 900,
    });
  });

  it('rethrows any other error unchanged (AC-1)', async () => {
    silence();
    const failure = new Error('database down');
    const { controller } = passwordResetController(() =>
      Promise.reject(failure),
    );

    expect(
      await rejection(
        controller.requestPasswordReset({ email: 'ada@example.com' }),
      ),
    ).toBe(failure);
  });
});

function confirmController(execute: ConfirmPasswordReset['execute']) {
  const spy = vi.fn(execute);
  const controller = controllerOf(
    {} as unknown as SignIn,
    {} as unknown as RefreshSession,
    {} as unknown as SignOut,
    {} as unknown as VerifyEmail,
    {} as unknown as RequestPasswordReset,
    { execute: spy } as unknown as ConfirmPasswordReset,
  ) as unknown as {
    confirmPasswordReset(body: {
      token: string;
      password: string;
      passwordConfirmation: string;
    }): Promise<void>;
  };
  return { controller, execute: spy };
}

describe('AuthController.confirmPasswordReset (US-01-10-api AC-1, AC-4, AC-7)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const body = {
    token: 'sent-token',
    password: 'Abcdef1!',
    passwordConfirmation: 'Abcdef1!',
  };

  it('passes only the token and the password on and logs one line with exactly { userId } (AC-1, AC-7)', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const { controller, execute } = confirmController(() =>
      Promise.resolve({ userId: 'user-1' }),
    );

    await expect(
      controller.confirmPasswordReset(body),
    ).resolves.toBeUndefined();

    expect(execute).toHaveBeenCalledExactlyOnceWith({
      token: 'sent-token',
      password: 'Abcdef1!',
    });
    expect(log).toHaveBeenCalledExactlyOnceWith('password reset completed', {
      userId: 'user-1',
    });
  });

  it.each([
    {
      name: 'PasswordResetLinkExpiredError',
      make: () => new PasswordResetLinkExpiredError(),
      code: 'password_reset_link_expired',
    },
    {
      name: 'PasswordResetLinkInvalidError',
      make: () => new PasswordResetLinkInvalidError(),
      code: 'password_reset_link_invalid',
    },
  ])(
    'maps $name to 422 $code and logs nothing (AC-4, AC-7)',
    async ({ make, code }) => {
      const log = vi
        .spyOn(Logger.prototype, 'log')
        .mockImplementation(() => {});
      const { controller } = confirmController(() => Promise.reject(make()));

      const error = await rejection(controller.confirmPasswordReset(body));

      expect(error).toBeInstanceOf(ApiErrorException);
      expect((error as ApiErrorException).getStatus()).toBe(422);
      expect((error as ApiErrorException).getResponse()).toEqual({ code });
      expect(log).not.toHaveBeenCalled();
    },
  );

  it('rethrows any other error unchanged and logs nothing (AC-7)', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const failure = new Error('database down');
    const { controller } = confirmController(() => Promise.reject(failure));

    expect(await rejection(controller.confirmPasswordReset(body))).toBe(
      failure,
    );
    expect(log).not.toHaveBeenCalled();
  });
});
