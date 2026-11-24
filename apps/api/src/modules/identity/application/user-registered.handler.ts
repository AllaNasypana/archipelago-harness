import { Logger } from '@nestjs/common';
import { OutboxHandler, type OutboxEvent } from '../../../common/outbox.js';
import { USER_REGISTERED_EVENT } from './account-registration.js';
import type { IssueVerificationEmail } from './issue-verification-email.js';

export class UserRegisteredHandler extends OutboxHandler {
  readonly type = USER_REGISTERED_EVENT;
  private readonly logger = new Logger(UserRegisteredHandler.name);

  constructor(private readonly issueVerificationEmail: IssueVerificationEmail) {
    super();
  }

  /** A missing `ids.userId` counts as a missing user (AC-2). A failure is logged by the outbox processor. */
  async handle(event: OutboxEvent): Promise<void> {
    const userId = event.ids.userId ?? '';
    const outcome = await this.issueVerificationEmail.execute({
      userId,
      locale: event.locale,
    });
    this.logger.log(`verification email ${outcome}`, { userId });
  }
}
