import { Logger } from '@nestjs/common';
import { vi } from 'vitest';
import { ApiErrorException } from '../../../common/api-error.js';
import type { RefreshSession } from '../application/refresh-session.js';
import type { SignIn } from '../application/sign-in.js';
import type { SignOut } from '../application/sign-out.js';
import type { VerifyEmail } from '../application/verify-email.js';
import {
  SessionExpiredError,
  SessionInvalidError,
  VerificationLinkExpiredError,
  VerificationLinkInvalidError,
} from '../domain/errors.js';
import { AuthController } from './auth.controller.js';

function controllerWith(execute: RefreshSession['execute']) {
  const spy = vi.fn(execute);
  const controller = new AuthController(
    {} as unknown as SignIn,
    { execute: spy } as unknown as RefreshSession,
    {} as unknown as SignOut,
    {} as unknown as VerifyEmail,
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
  const controller = new AuthController(
    {} as unknown as SignIn,
    {} as unknown as RefreshSession,
    { execute: spy } as unknown as SignOut,
    {} as unknown as VerifyEmail,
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
  const controller = new AuthController(
    {} as unknown as SignIn,
    {} as unknown as RefreshSession,
    {} as unknown as SignOut,
    { execute: spy } as unknown as VerifyEmail,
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
