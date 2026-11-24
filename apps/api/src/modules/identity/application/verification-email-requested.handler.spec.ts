import { Logger } from '@nestjs/common';
import { vi } from 'vitest';
import type { OutboxEvent } from '../../../common/outbox.js';
import type { IssueVerificationEmail } from './issue-verification-email.js';
import { VerificationEmailRequestedHandler } from './verification-email-requested.handler.js';

function setup(execute: IssueVerificationEmail['execute']) {
  const spy = vi.fn(execute);
  const handler = new VerificationEmailRequestedHandler({
    execute: spy,
  } as unknown as IssueVerificationEmail);
  return { handler, execute: spy };
}

const event = (ids: Record<string, string>, locale: 'en' | 'uk' = 'uk') =>
  ({
    id: 'event-1',
    type: 'identity.verification_email_requested',
    ids,
    locale,
    attempt: 1,
  }) satisfies OutboxEvent;

describe('VerificationEmailRequestedHandler (AC-6)', () => {
  it('handles identity.verification_email_requested and forwards the user id and locale (AC-6)', async () => {
    const { handler, execute } = setup(() => Promise.resolve('sent'));

    await handler.handle(event({ userId: 'user-1' }, 'uk'));

    expect(handler.type).toBe('identity.verification_email_requested');
    expect(execute).toHaveBeenCalledExactlyOnceWith({
      userId: 'user-1',
      locale: 'uk',
    });
  });

  it.each(['sent', 'skipped'] as const)(
    'logs "verification email %s" with exactly { userId } (AC-6)',
    async (outcome) => {
      const { handler } = setup(() => Promise.resolve(outcome));
      const log = vi
        .spyOn(Logger.prototype, 'log')
        .mockImplementation(() => {});
      try {
        await handler.handle(event({ userId: 'user-1' }));

        expect(log).toHaveBeenCalledExactlyOnceWith(
          `verification email ${outcome}`,
          { userId: 'user-1' },
        );
      } finally {
        log.mockRestore();
      }
    },
  );

  it('treats a missing ids.userId as a missing user (AC-6)', async () => {
    const { handler, execute } = setup(() => Promise.resolve('skipped'));

    await handler.handle(event({}));

    expect(execute).toHaveBeenCalledExactlyOnceWith({
      userId: '',
      locale: 'uk',
    });
  });

  it('lets a use-case error propagate so the outbox retries (AC-6)', async () => {
    const failure = new Error('smtp down');
    const { handler } = setup(() => Promise.reject(failure));

    await expect(handler.handle(event({ userId: 'user-1' }))).rejects.toBe(
      failure,
    );
  });
});
