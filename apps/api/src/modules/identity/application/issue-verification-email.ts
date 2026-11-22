import type { Clock } from '../../../common/clock.js';
import type { EmailSender } from '../../../common/email-sender.js';
import type { OutboxLocale } from '../../../common/outbox.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import { verificationExpiresAt } from '../domain/email-verification.js';
import type { AccountRepository } from './account-repository.js';
import type { EmailVerificationRepository } from './email-verification-repository.js';
import type { EmailVerificationTokenGenerator } from './email-verification-token-generator.js';
import { verificationEmail, verificationLink } from './verification-email.js';

export class IssueVerificationEmail {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly accounts: AccountRepository,
    private readonly verifications: EmailVerificationRepository,
    private readonly tokens: EmailVerificationTokenGenerator,
    private readonly sender: EmailSender,
    private readonly webBaseUrl: string,
  ) {}

  /**
   * Stores a fresh token (superseding unused ones), then mails the link after commit. A send
   * error propagates unchanged so the outbox retries with a new token (D-01-12).
   */
  async execute({
    userId,
    locale,
  }: {
    userId: string;
    locale: OutboxLocale;
  }): Promise<'sent' | 'skipped'> {
    if (!userId) return 'skipped';

    const issued = await this.unitOfWork.run(async (tx) => {
      const account = await this.accounts.findAccount(userId, tx);
      if (!account || account.emailVerifiedAt) return null;
      const now = this.clock.now();
      const { token, hash } = this.tokens.generate();
      await this.verifications.issue(
        { userId, tokenHash: hash, expiresAt: verificationExpiresAt(now), now },
        tx,
      );
      return { email: account.email, token };
    });
    if (!issued) return 'skipped';

    const link = verificationLink(this.webBaseUrl, locale, issued.token);
    await this.sender.send({
      to: issued.email,
      ...verificationEmail(locale, link),
    });
    return 'sent';
  }
}
