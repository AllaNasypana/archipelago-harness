import { randomUUID } from 'node:crypto';
import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { EmailSender } from '../../common/email-sender.js';
import { findMessagesTo } from '../../../test/support/mailpit.js';
import { EmailModule } from './email.module.js';

describe('SmtpEmailSender (Mailpit)', () => {
  let moduleRef: TestingModule;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot(), EmailModule],
    }).compile();
    await moduleRef.init();
  });

  afterAll(async () => {
    await moduleRef?.close();
  });

  it('delivers recipient, sender, subject and body to Mailpit (AC-5)', async () => {
    const to = `${randomUUID()}@example.test`;

    await moduleRef.get(EmailSender).send({
      to,
      subject: 'Subject for the SMTP test',
      text: 'Body for the SMTP test',
      html: '<p>Body for the SMTP test</p>',
    });

    const messages = await findMessagesTo(to);
    expect(messages).toHaveLength(1);
    expect(messages[0]?.From.Address).toBe(process.env.EMAIL_FROM);
    expect(messages[0]?.Subject).toBe('Subject for the SMTP test');
    expect(messages[0]?.Text).toContain('Body for the SMTP test');
  });
});
