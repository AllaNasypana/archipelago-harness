import type { ExecutionContext } from '@nestjs/common';
import { ApiErrorException } from '../../../common/api-error.js';
import type { AuthenticateAccessToken } from '../application/authenticate-access-token.js';
import { SessionExpiredError, SessionInvalidError } from '../domain/errors.js';
import { SessionGuard } from './session.guard.js';

interface FakeRequest {
  headers: Record<string, string>;
  principal?: unknown;
}

function setup(authorization?: string) {
  const execute = vi.fn();
  const guard = new SessionGuard({
    execute,
  } as unknown as AuthenticateAccessToken);
  const request: FakeRequest = {
    headers: authorization === undefined ? {} : { authorization },
  };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { execute, guard, request, context };
}

async function expectSessionInvalid(attempt: Promise<unknown>): Promise<void> {
  const error: unknown = await attempt.then(
    () => undefined,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(ApiErrorException);
  const exception = error as ApiErrorException;
  expect(exception.getStatus()).toBe(401);
  expect(exception.getResponse()).toEqual({ code: 'session_invalid' });
}

describe('SessionGuard', () => {
  it.each([
    ['no Authorization header', undefined],
    ['a non-bearer scheme', 'Basic abc'],
    ['a bearer with no token', 'Bearer'],
    ['a bearer with an empty token', 'Bearer '],
    ['a bearer with two tokens', 'Bearer a b'],
  ])(
    'answers 401 session_invalid for %s without calling the use case (AC-8)',
    async (_name, header) => {
      const { execute, guard, request, context } = setup(header);

      await expectSessionInvalid(guard.canActivate(context));

      expect(execute).not.toHaveBeenCalled();
      expect(request.principal).toBeUndefined();
    },
  );

  it('answers 401 session_invalid when the use case refuses the token and attaches no principal (AC-8)', async () => {
    const { execute, guard, request, context } = setup('Bearer tok');
    execute.mockRejectedValue(new SessionInvalidError());

    await expectSessionInvalid(guard.canActivate(context));

    expect(execute).toHaveBeenCalledWith('tok');
    expect(request.principal).toBeUndefined();
  });

  it('answers 401 session_expired when the use case reports an expired session and attaches no principal (AC-3, AC-4)', async () => {
    const { execute, guard, request, context } = setup('Bearer tok');
    execute.mockRejectedValue(new SessionExpiredError());

    const error: unknown = await guard.canActivate(context).then(
      () => undefined,
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(ApiErrorException);
    expect((error as ApiErrorException).getStatus()).toBe(401);
    expect((error as ApiErrorException).getResponse()).toEqual({
      code: 'session_expired',
    });
    expect(request.principal).toBeUndefined();
  });

  it('turns any other failure of the use case into 401 session_invalid too (AC-8)', async () => {
    const { execute, guard, request, context } = setup('Bearer tok');
    execute.mockRejectedValue(new Error('database down'));

    await expectSessionInvalid(guard.canActivate(context));

    expect(request.principal).toBeUndefined();
  });

  it.each(['Bearer tok', 'bearer tok', 'BEARER tok'])(
    'accepts %j, the scheme is case-insensitive, and attaches the principal (AC-1, AC-8)',
    async (header) => {
      const { execute, guard, request, context } = setup(header);
      execute.mockResolvedValue({ userId: 'u1', sessionId: 's1' });

      await expect(guard.canActivate(context)).resolves.toBe(true);

      expect(execute).toHaveBeenCalledWith('tok');
      expect(request.principal).toEqual({ userId: 'u1', sessionId: 's1' });
    },
  );
});
