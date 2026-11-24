import { isEmail } from 'class-validator';

export const EMAIL_CONFIG = Symbol('EMAIL_CONFIG');

export interface EmailConfig {
  smtpUrl: string;
  from: string;
}

/** Its message names the failed check only, never the value (AGENTS.md §7). */
export class EmailConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EmailConfigError';
  }
}

export function parseEmailConfig(
  env: Record<string, string | undefined>,
): EmailConfig {
  const smtpUrl = env.SMTP_URL;
  if (!smtpUrl) throw new EmailConfigError('SMTP_URL is missing');

  let parsed: URL;
  try {
    parsed = new URL(smtpUrl);
  } catch {
    // The URL parser's own error carries the input, so it is not attached as a cause.
    throw new EmailConfigError('SMTP_URL is not a valid URL');
  }
  if (parsed.protocol !== 'smtp:' && parsed.protocol !== 'smtps:') {
    throw new EmailConfigError('SMTP_URL scheme must be smtp or smtps');
  }
  if (!parsed.hostname) throw new EmailConfigError('SMTP_URL host is missing');

  const from = env.EMAIL_FROM;
  if (!from) throw new EmailConfigError('EMAIL_FROM is missing');
  if (from.trim() !== from || /[,<>]/.test(from) || !isEmail(from)) {
    throw new EmailConfigError('EMAIL_FROM must be a single email address');
  }

  return { smtpUrl, from };
}
