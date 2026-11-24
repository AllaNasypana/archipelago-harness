import type { OutboxLocale } from '../../../common/outbox.js';
import { escapeHtml } from './escape-html.js';

export interface PasswordResetEmail {
  subject: string;
  text: string;
  html: string;
}

interface Copy {
  subject: string;
  intro: string;
  htmlIntro: string;
  button: string;
  expiry: string;
  fallback: string;
  security: string;
}

const COPY: Record<OutboxLocale, Copy> = {
  en: {
    subject: 'Reset your password',
    intro:
      'Open the link below to set a new password for your Archipelago account.',
    htmlIntro:
      'Select the button below to set a new password for your Archipelago account.',
    button: 'Reset password',
    expiry:
      'This link expires in 30 minutes and can be used only once. If it has expired, request a new one from the sign-in page.',
    fallback: 'If the button does not work, copy this link into your browser:',
    security:
      'If you did not ask to reset your password, ignore this email and your password will not change. Do not forward this link: anyone who has it can set a new password for your account.',
  },
  uk: {
    subject: 'Скидання пароля',
    intro:
      'Перейдіть за посиланням нижче, щоб установити новий пароль для свого облікового запису Archipelago.',
    htmlIntro:
      'Натисніть кнопку нижче, щоб установити новий пароль для свого облікового запису Archipelago.',
    button: 'Скинути пароль',
    expiry:
      'Посилання дійсне 30 хвилин, і ним можна скористатися лише один раз. Якщо термін дії минув, запросіть нове посилання на сторінці входу.',
    fallback:
      'Якщо кнопка не працює, скопіюйте це посилання в адресний рядок браузера:',
    security:
      'Якщо ви не просили скинути пароль, просто проігноруйте цей лист — ваш пароль не зміниться. Не пересилайте це посилання: будь-хто, у кого воно є, зможе встановити новий пароль для вашого облікового запису.',
  },
};

export function passwordResetLink(
  webBaseUrl: string,
  locale: OutboxLocale,
  token: string,
): string {
  const url = new URL(`/${locale}/reset-password`, webBaseUrl);
  url.searchParams.set('token', token);
  return url.toString();
}

/** The only dynamic value is the link; it is HTML-escaped where it enters the markup. */
export function passwordResetEmail(
  locale: OutboxLocale,
  link: string,
): PasswordResetEmail {
  const copy = COPY[locale];
  const safeLink = escapeHtml(link);
  const text = `${copy.subject}

${copy.intro}

${link}

${copy.expiry}

${copy.security}
`;
  const html = `<!doctype html>
<html lang="${locale}">
<head><meta charset="utf-8"><title>${copy.subject}</title></head>
<body style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.5;">
<h1 style="font-size: 20px;">${copy.subject}</h1>
<p>${copy.htmlIntro}</p>
<p><a href="${safeLink}" style="display: inline-block; padding: 10px 20px; background-color: #1d4ed8; color: #ffffff; text-decoration: none; border-radius: 6px;">${copy.button}</a></p>
<p>${copy.expiry}</p>
<p>${copy.fallback}<br>${safeLink}</p>
<p>${copy.security}</p>
</body>
</html>
`;
  return { subject: copy.subject, text, html };
}
