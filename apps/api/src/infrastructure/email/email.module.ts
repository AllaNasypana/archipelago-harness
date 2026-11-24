import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EmailSender } from '../../common/email-sender.js';
import { EMAIL_CONFIG, parseEmailConfig } from './email-config.js';
import { SmtpEmailSender } from './smtp-email-sender.js';

/** Validates the SMTP configuration at startup and exports only the `EmailSender` port. */
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: EMAIL_CONFIG,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        parseEmailConfig({
          SMTP_URL: config.get<string>('SMTP_URL'),
          EMAIL_FROM: config.get<string>('EMAIL_FROM'),
        }),
    },
    { provide: EmailSender, useClass: SmtpEmailSender },
  ],
  exports: [EmailSender],
})
export class EmailModule {}
