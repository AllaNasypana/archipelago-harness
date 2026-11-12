import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { EmailConfigError } from './email-config.js';
import { EmailModule } from './email.module.js';

describe('EmailModule bootstrap', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('aborts startup on an invalid SMTP_URL without exposing it (AC-5)', async () => {
    vi.stubEnv('SMTP_URL', 'http://user:secret-pw@x');
    vi.stubEnv('EMAIL_FROM', 'no-reply@archipelago.local');

    const error = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ ignoreEnvFile: true }), EmailModule],
    })
      .compile()
      .then(
        () => undefined,
        (reason: unknown) => reason,
      );

    expect(error).toBeInstanceOf(EmailConfigError);
    expect((error as Error).message).not.toContain('secret-pw');
  });
});
