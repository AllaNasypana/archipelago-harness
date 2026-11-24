import { vi } from 'vitest';
import type { OutboxEvent } from '../../../common/outbox.js';
import type { IssueVerificationEmail } from './issue-verification-email.js';
import { UserRegisteredHandler } from './user-registered.handler.js';

function setup(execute: IssueVerificationEmail['execute']) {
  const spy = vi.fn(execute);
  const handler = new UserRegisteredHandler({
    execute: spy,
  } as unknown as IssueVerificationEmail);
  return { handler, execute: spy };
}

const event = (ids: Record<string, string>, locale: 'en' | 'uk' = 'uk') =>
  ({
    id: 'event-1',
    type: 'identity.user_registered',
    ids,
    locale,
    attempt: 1,
  }) satisfies OutboxEvent;

describe('UserRegisteredHandler', () => {
  it('handles identity.user_registered and forwards the user id and locale (AC-1)', async () => {
    const { handler, execute } = setup(() => Promise.resolve('sent'));

    await handler.handle(event({ userId: 'user-1' }, 'uk'));

    expect(handler.type).toBe('identity.user_registered');
    expect(execute).toHaveBeenCalledExactlyOnceWith({
      userId: 'user-1',
      locale: 'uk',
    });
  });

  it('treats a missing ids.userId as a missing user (AC-2)', async () => {
    const { handler, execute } = setup(() => Promise.resolve('skipped'));

    await handler.handle(event({}));

    expect(execute).toHaveBeenCalledExactlyOnceWith({
      userId: '',
      locale: 'uk',
    });
  });

  it('lets a use-case error propagate so the outbox retries (AC-1)', async () => {
    const failure = new Error('smtp down');
    const { handler } = setup(() => Promise.reject(failure));

    await expect(handler.handle(event({ userId: 'user-1' }))).rejects.toBe(
      failure,
    );
  });
});
