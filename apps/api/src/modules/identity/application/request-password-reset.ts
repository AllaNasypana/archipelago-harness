import type { Clock } from '../../../common/clock.js';
import type { Outbox } from '../../../common/outbox.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import { normalizeEmail } from '../domain/email.js';
import {
  PasswordResetCooldownError,
  ThrottledError,
} from '../domain/errors.js';
import { passwordResetCooldown } from '../domain/password-reset.js';
import type { ThrottlePolicy } from '../domain/throttle-policy.js';
import type { AccountRepository } from './account-repository.js';
import type { AttemptThrottle } from './attempt-throttle.js';

export const PASSWORD_RESET_REQUESTED_EVENT =
  'identity.password_reset_requested';

export interface RequestPasswordResetCommand {
  email: string;
  clientKey: string;
  locale: unknown;
}

/**
 * Accepts a reset request for any email (BR-005): the cooldown and the `password_reset` throttle
 * both key on the normalized email, so a refusal looks the same for known and unknown addresses
 * (D-01-33). Only an existing account gets an outbox event; the token is issued at dispatch.
 */
export class RequestPasswordReset {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly accounts: AccountRepository,
    private readonly throttle: AttemptThrottle,
    private readonly outbox: Outbox,
    private readonly policy: ThrottlePolicy,
  ) {}

  async execute({
    email,
    clientKey,
    locale,
  }: RequestPasswordResetCommand): Promise<void> {
    const key = normalizeEmail(email);
    const now = await this.unitOfWork.run(async (tx) => {
      const now = this.clock.now();
      const counter = await this.throttle.lockCounter(
        this.policy,
        'account',
        key,
        now,
        tx,
      );
      const cooldown = passwordResetCooldown(counter, now);
      const cooldownWait = cooldown.admit ? 0 : cooldown.retryAfterSeconds;
      try {
        await this.throttle.reserveInTransaction(
          this.policy,
          { account: key, client: clientKey },
          now,
          tx,
        );
      } catch (error) {
        if (error instanceof ThrottledError) {
          throw new ThrottledError(
            error.scope,
            error.failureCount,
            Math.max(error.retryAfterSeconds, cooldownWait),
          );
        }
        throw error;
      }
      if (!cooldown.admit) {
        throw new PasswordResetCooldownError(cooldown.retryAfterSeconds);
      }

      const account = await this.accounts.findCredentials(key, tx);
      if (account) {
        await this.outbox.enqueue(
          {
            type: PASSWORD_RESET_REQUESTED_EVENT,
            ids: { userId: account.userId },
            locale: typeof locale === 'string' ? locale : undefined,
          },
          tx,
        );
      }
      return now;
    });

    await this.throttle.deleteExpired(this.policy.name, now);
  }
}
