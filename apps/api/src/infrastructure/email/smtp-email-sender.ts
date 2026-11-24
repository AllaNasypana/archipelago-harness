import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import { type EmailMessage, EmailSender } from '../../common/email-sender.js';
import { EMAIL_CONFIG, type EmailConfig } from './email-config.js';

/** Failures propagate to the outbox processor, which records them; nothing is logged here. */
@Injectable()
export class SmtpEmailSender extends EmailSender implements OnModuleDestroy {
  private readonly transport: Transporter;

  constructor(@Inject(EMAIL_CONFIG) private readonly config: EmailConfig) {
    super();
    this.transport = createTransport({
      url: config.smtpUrl,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 30_000,
    });
  }

  async send(message: EmailMessage): Promise<void> {
    await this.transport.sendMail({ from: this.config.from, ...message });
  }

  onModuleDestroy(): void {
    this.transport.close();
  }
}
