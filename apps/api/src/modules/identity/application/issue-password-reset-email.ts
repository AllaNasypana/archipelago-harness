import type { Clock } from '../../../common/clock.js';
import type { EmailSender } from '../../../common/email-sender.js';
import type { OutboxLocale } from '../../../common/outbox.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import { resetTokenExpiresAt } from '../domain/password-reset.js';
import type { AccountRepository } from './account-repository.js';
import type { EmailVerificationTokenGenerator } from './email-verification-token-generator.js';
import {
  passwordResetEmail,
  passwordResetLink,
} from './password-reset-email.js';
import type { PasswordResetTokenRepository } from './password-reset-token-repository.js';

export class IssuePasswordResetEmail {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly accounts: AccountRepository,
    private readonly resets: PasswordResetTokenRepository,
    private readonly tokens: EmailVerificationTokenGenerator,
    private readonly sender: EmailSender,
    private readonly webBaseUrl: string,
  ) {}

  /**
   * Stores a fresh token (superseding unused ones), then mails the link after commit. Every
   * existing account qualifies (D-01-33). A send error propagates unchanged so the outbox retries
   * with a new token (D-01-12).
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
      if (!account) return null;
      const now = this.clock.now();
      const { token, hash } = this.tokens.generate();
      await this.resets.issue(
        { userId, tokenHash: hash, expiresAt: resetTokenExpiresAt(now), now },
        tx,
      );
      return { email: account.email, token };
    });
    if (!issued) return 'skipped';

    const link = passwordResetLink(this.webBaseUrl, locale, issued.token);
    await this.sender.send({
      to: issued.email,
      ...passwordResetEmail(locale, link),
    });
    return 'sent';
  }
}
