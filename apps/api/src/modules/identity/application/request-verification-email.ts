import type { Clock } from '../../../common/clock.js';
import type { Outbox } from '../../../common/outbox.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import {
  EmailAlreadyVerifiedError,
  SessionInvalidError,
  ThrottledError,
  VerificationEmailCooldownError,
} from '../domain/errors.js';
import type { ThrottlePolicy } from '../domain/throttle-policy.js';
import { resendCooldown } from '../domain/verification-resend.js';
import type { AccountRepository } from './account-repository.js';
import type { AttemptThrottle } from './attempt-throttle.js';

export const VERIFICATION_EMAIL_REQUESTED_EVENT =
  'identity.verification_email_requested';

export interface RequestVerificationEmailCommand {
  userId: string;
  clientKey: string;
  locale: unknown;
}

/**
 * Accepts a resend for a signed-in, unverified user (BR-004, D-01-32): the user row lock serializes
 * resends, the 60 s cooldown and the `verification_resend` throttle are both checked inside the
 * transaction, and any refusal rolls back the throttle reservation.
 */
export class RequestVerificationEmail {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly accounts: AccountRepository,
    private readonly throttle: AttemptThrottle,
    private readonly outbox: Outbox,
    private readonly policy: ThrottlePolicy,
  ) {}

  async execute({
    userId,
    clientKey,
    locale,
  }: RequestVerificationEmailCommand): Promise<void> {
    const now = await this.unitOfWork.run(async (tx) => {
      const state = await this.accounts.lockVerificationRequest(userId, tx);
      if (!state) throw new SessionInvalidError();
      const now = this.clock.now();
      if (state.emailVerifiedAt) throw new EmailAlreadyVerifiedError();

      const cooldown = resendCooldown(state.verificationEmailRequestedAt, now);
      const cooldownWait = cooldown.admit ? 0 : cooldown.retryAfterSeconds;
      try {
        await this.throttle.reserveInTransaction(
          this.policy,
          { account: userId, client: clientKey },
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
        throw new VerificationEmailCooldownError(cooldown.retryAfterSeconds);
      }

      await this.accounts.recordVerificationEmailRequest(userId, now, tx);
      await this.outbox.enqueue(
        {
          type: VERIFICATION_EMAIL_REQUESTED_EVENT,
          ids: { userId },
          locale: typeof locale === 'string' ? locale : undefined,
        },
        tx,
      );
      return now;
    });

    await this.throttle.deleteExpired(this.policy.name, now);
  }
}
