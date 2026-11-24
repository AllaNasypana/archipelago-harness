import { Logger } from '@nestjs/common';
import { OutboxHandler, type OutboxEvent } from '../../../common/outbox.js';
import type { IssuePasswordResetEmail } from './issue-password-reset-email.js';
import { PASSWORD_RESET_REQUESTED_EVENT } from './request-password-reset.js';

export class PasswordResetRequestedHandler extends OutboxHandler {
  readonly type = PASSWORD_RESET_REQUESTED_EVENT;
  private readonly logger = new Logger(PasswordResetRequestedHandler.name);

  constructor(
    private readonly issuePasswordResetEmail: IssuePasswordResetEmail,
  ) {
    super();
  }

  /** A missing `ids.userId` counts as a missing user. A failure is logged by the outbox processor. */
  async handle(event: OutboxEvent): Promise<void> {
    const userId = event.ids.userId ?? '';
    const outcome = await this.issuePasswordResetEmail.execute({
      userId,
      locale: event.locale,
    });
    this.logger.log(`password reset email ${outcome}`, { userId });
  }
}
