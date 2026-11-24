import type { Clock } from '../../../common/clock.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import { verificationOutcome } from '../domain/email-verification.js';
import {
  VerificationLinkExpiredError,
  VerificationLinkInvalidError,
} from '../domain/errors.js';
import type { AccountRepository } from './account-repository.js';
import type { EmailVerificationRepository } from './email-verification-repository.js';
import type { EmailVerificationTokenGenerator } from './email-verification-token-generator.js';

export class VerifyEmail {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly verifications: EmailVerificationRepository,
    private readonly accounts: AccountRepository,
    private readonly tokens: EmailVerificationTokenGenerator,
  ) {}

  /** One transaction: the row lock makes concurrent calls queue, so exactly one consumes the token (AC-6). */
  async execute({ token }: { token: string }): Promise<{ userId: string }> {
    const now = this.clock.now();
    const hash = this.tokens.hash(token);

    return this.unitOfWork.run(async (tx) => {
      const row = await this.verifications.findForUpdate(hash, tx);
      const outcome = verificationOutcome(row, now);
      if (outcome === 'expired') throw new VerificationLinkExpiredError();
      if (outcome === 'invalid' || !row)
        throw new VerificationLinkInvalidError();
      if (!(await this.verifications.consume(row.id, now, tx))) {
        throw new VerificationLinkInvalidError();
      }
      await this.accounts.markEmailVerified(row.userId, now, tx);
      return { userId: row.userId };
    });
  }
}
