import { Logger } from '@nestjs/common';
import { OutboxHandler, type OutboxEvent } from '../../../common/outbox.js';
import type { IssueVerificationEmail } from './issue-verification-email.js';
import { VERIFICATION_EMAIL_REQUESTED_EVENT } from './request-verification-email.js';

export class VerificationEmailRequestedHandler extends OutboxHandler {
  readonly type = VERIFICATION_EMAIL_REQUESTED_EVENT;
  private readonly logger = new Logger(VerificationEmailRequestedHandler.name);

  constructor(private readonly issueVerificationEmail: IssueVerificationEmail) {
    super();
  }

  /** A missing `ids.userId` counts as a missing user. A failure is logged by the outbox processor. */
  async handle(event: OutboxEvent): Promise<void> {
    const userId = event.ids.userId ?? '';
    const outcome = await this.issueVerificationEmail.execute({
      userId,
      locale: event.locale,
    });
    this.logger.log(`verification email ${outcome}`, { userId });
  }
}
