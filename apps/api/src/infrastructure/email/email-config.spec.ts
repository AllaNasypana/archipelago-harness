import { EmailConfigError, parseEmailConfig } from './email-config.js';

const URL_OK = 'smtp://localhost:1025';
const FROM_OK = 'no-reply@archipelago.local';

function failureOf(env: Record<string, string | undefined>): unknown {
  try {
    parseEmailConfig(env);
  } catch (error) {
    return error;
  }
  return undefined;
}

describe('parseEmailConfig', () => {
  it.each([
    ['plain smtp', URL_OK],
    [
      'smtps with credentials and Unicode',
      'smtps://user:pässwörd@mail.example.test:465',
    ],
  ])('accepts %s (AC-5)', (_name, smtpUrl) => {
    expect(
      parseEmailConfig({ SMTP_URL: smtpUrl, EMAIL_FROM: FROM_OK }),
    ).toEqual({
      smtpUrl,
      from: FROM_OK,
    });
  });

  it.each<[string, Record<string, string | undefined>, string]>([
    ['a missing SMTP_URL', { EMAIL_FROM: FROM_OK }, 'SMTP_URL is missing'],
    [
      'an empty SMTP_URL',
      { SMTP_URL: '', EMAIL_FROM: FROM_OK },
      'SMTP_URL is missing',
    ],
    [
      'an SMTP_URL that is not a URL',
      { SMTP_URL: 'not a url :: secret-pw', EMAIL_FROM: FROM_OK },
      'SMTP_URL is not a valid URL',
    ],
    [
      'an http SMTP_URL',
      { SMTP_URL: 'http://user:secret-pw@localhost:1025', EMAIL_FROM: FROM_OK },
      'SMTP_URL scheme must be smtp or smtps',
    ],
    [
      'an SMTP_URL without a host',
      { SMTP_URL: 'smtp://', EMAIL_FROM: FROM_OK },
      'SMTP_URL host is missing',
    ],
    ['a missing EMAIL_FROM', { SMTP_URL: URL_OK }, 'EMAIL_FROM is missing'],
    [
      'an empty EMAIL_FROM',
      { SMTP_URL: URL_OK, EMAIL_FROM: '' },
      'EMAIL_FROM is missing',
    ],
    [
      'an EMAIL_FROM that is not an address',
      { SMTP_URL: URL_OK, EMAIL_FROM: 'not-an-email' },
      'EMAIL_FROM must be a single email address',
    ],
    [
      'two addresses in EMAIL_FROM',
      { SMTP_URL: URL_OK, EMAIL_FROM: 'a@x.test,b@x.test' },
      'EMAIL_FROM must be a single email address',
    ],
    [
      'a display name in EMAIL_FROM',
      { SMTP_URL: URL_OK, EMAIL_FROM: 'Name <a@x.test>' },
      'EMAIL_FROM must be a single email address',
    ],
    [
      'a padded EMAIL_FROM',
      { SMTP_URL: URL_OK, EMAIL_FROM: ' a@x.test' },
      'EMAIL_FROM must be a single email address',
    ],
  ])(
    'rejects %s with its exact message and never echoes the value (AC-5)',
    (_name, env, message) => {
      const error = failureOf(env);

      expect(error).toBeInstanceOf(EmailConfigError);
      expect((error as Error).message).toBe(message);
      for (const value of Object.values(env)) {
        if (value && value.trim().length > 0) {
          expect((error as Error).message).not.toContain(value.trim());
        }
      }
      expect((error as Error).message).not.toContain('secret-pw');
    },
  );
});
