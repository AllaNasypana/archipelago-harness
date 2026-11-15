import { vi } from 'vitest';
import { ApiErrorException } from '../../../common/api-error.js';
import type { RefreshSession } from '../application/refresh-session.js';
import type { SignIn } from '../application/sign-in.js';
import { SessionExpiredError, SessionInvalidError } from '../domain/errors.js';
import { AuthController } from './auth.controller.js';

function controllerWith(execute: RefreshSession['execute']) {
  const spy = vi.fn(execute);
  const controller = new AuthController(
    {} as unknown as SignIn,
    { execute: spy } as unknown as RefreshSession,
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
