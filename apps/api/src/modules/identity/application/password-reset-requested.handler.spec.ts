import { Logger } from '@nestjs/common';
import { vi } from 'vitest';
import type { OutboxEvent } from '../../../common/outbox.js';
import type { IssuePasswordResetEmail } from './issue-password-reset-email.js';
import { PasswordResetRequestedHandler } from './password-reset-requested.handler.js';

function setup(execute: IssuePasswordResetEmail['execute']) {
  const spy = vi.fn(execute);
  const handler = new PasswordResetRequestedHandler({
    execute: spy,
  } as unknown as IssuePasswordResetEmail);
  return { handler, execute: spy };
}

const event = (ids: Record<string, string>, locale: 'en' | 'uk' = 'uk') =>
  ({
    id: 'event-1',
    type: 'identity.password_reset_requested',
    ids,
    locale,
    attempt: 1,
  }) satisfies OutboxEvent;

describe('PasswordResetRequestedHandler (AC-3)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('handles identity.password_reset_requested and forwards the user id and locale (AC-3)', async () => {
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const { handler, execute } = setup(() => Promise.resolve('sent'));

    await handler.handle(event({ userId: 'user-1' }, 'uk'));

    expect(handler.type).toBe('identity.password_reset_requested');
    expect(execute).toHaveBeenCalledExactlyOnceWith({
      userId: 'user-1',
      locale: 'uk',
    });
  });

  it.each(['sent', 'skipped'] as const)(
    'logs "password reset email %s" with exactly { userId } (AC-3, ADR-007)',
    async (outcome) => {
      const { handler } = setup(() => Promise.resolve(outcome));
      const log = vi
        .spyOn(Logger.prototype, 'log')
        .mockImplementation(() => {});

      await handler.handle(event({ userId: 'user-1' }));

      expect(log).toHaveBeenCalledExactlyOnceWith(
        `password reset email ${outcome}`,
        { userId: 'user-1' },
      );
    },
  );

  it('treats a missing ids.userId as a missing user (AC-3)', async () => {
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const { handler, execute } = setup(() => Promise.resolve('skipped'));

    await handler.handle(event({}));

    expect(execute).toHaveBeenCalledExactlyOnceWith({
      userId: '',
      locale: 'uk',
    });
  });

  it('lets a use-case error propagate so the outbox retries, and logs nothing (AC-3)', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const failure = new Error('smtp down');
    const { handler } = setup(() => Promise.reject(failure));

    await expect(handler.handle(event({ userId: 'user-1' }))).rejects.toBe(
      failure,
    );

    expect(log).not.toHaveBeenCalled();
  });
});
