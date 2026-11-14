import { vi } from 'vitest';
import { ApiErrorException } from '../../../common/api-error.js';
import type { GetAccount } from '../application/get-account.js';
import { SessionInvalidError } from '../domain/errors.js';
import { AccountController } from './account.controller.js';

const principal = { userId: 'user-1', sessionId: 'session-1' };

function controllerWith(execute: GetAccount['execute']) {
  const spy = vi.fn(execute);
  const getAccount = { execute: spy } as unknown as GetAccount;
  return { controller: new AccountController(getAccount), execute: spy };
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
