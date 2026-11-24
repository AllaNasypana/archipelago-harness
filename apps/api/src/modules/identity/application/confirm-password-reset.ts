import type { Clock } from '../../../common/clock.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import {
  PasswordResetLinkExpiredError,
  PasswordResetLinkInvalidError,
} from '../domain/errors.js';
import {
  passwordResetOutcome,
  type PasswordResetTokenState,
} from '../domain/password-reset.js';
import type { ThrottlePolicy } from '../domain/throttle-policy.js';
import type { AccountRepository } from './account-repository.js';
import type { AttemptThrottle } from './attempt-throttle.js';
import type { EmailVerificationTokenGenerator } from './email-verification-token-generator.js';
import type { PasswordHasher } from './password-hasher.js';
import type { PasswordResetTokenRepository } from './password-reset-token-repository.js';
import type { SessionRepository } from './session-repository.js';

/** Throws the refusal for a token that is not usable at `now`; returns the row otherwise. */
function assertUsable<T extends PasswordResetTokenState>(
  row: T | null,
  now: Date,
): T {
  const outcome = passwordResetOutcome(row, now);
  if (outcome === 'expired') throw new PasswordResetLinkExpiredError();
  if (outcome === 'invalid' || !row) throw new PasswordResetLinkInvalidError();
  return row;
}

export class ConfirmPasswordReset {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly resets: PasswordResetTokenRepository,
    private readonly accounts: AccountRepository,
    private readonly sessions: SessionRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: EmailVerificationTokenGenerator,
    private readonly throttle: AttemptThrottle,
    private readonly signInPolicy: ThrottlePolicy,
  ) {}

  /**
   * A cheap unlocked pre-check refuses a bad token before any Argon2 hash is computed; the hash runs
   * outside every transaction; one transaction then re-decides under the row lock and consumes the
   * token, so exactly one of concurrent calls succeeds (AC-6).
   */
  async execute({
    token,
    password,
  }: {
    token: string;
    password: string;
  }): Promise<{ userId: string }> {
    const now = this.clock.now();
    const tokenHash = this.tokens.hash(token);

    await this.unitOfWork.run(async (tx) => {
      assertUsable(await this.resets.find(tokenHash, tx), now);
    });
    const passwordHash = await this.hasher.hash(password);

    return this.unitOfWork.run(async (tx) => {
      const row = assertUsable(
        await this.resets.findForUpdate(tokenHash, tx),
        now,
      );
      if (!(await this.resets.consume(row.id, now, tx))) {
        throw new PasswordResetLinkInvalidError();
      }
      const emailNormalized = await this.accounts.resetPassword(
        { userId: row.userId, passwordHash, now },
        tx,
      );
      await this.sessions.revokeOpen(row.userId, now, tx);
      await this.throttle.clearCounter(
        this.signInPolicy,
        'account',
        emailNormalized,
        tx,
      );
      return { userId: row.userId };
    });
  }
}
