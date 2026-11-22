import type { OutboxLocale } from '../../../common/outbox.js';

export interface VerificationEmail {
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
    subject: 'Confirm your email address',
    intro:
      'Open the link below to confirm the email address of your Archipelago account.',
    htmlIntro:
      'Select the button below to confirm the email address of your Archipelago account.',
    button: 'Verify email',
    expiry:
      'This link expires in 24 hours and can be used only once. If it has expired, you can request a new one from your Account page.',
    fallback: 'If the button does not work, copy this link into your browser:',
    security:
      'If you did not create an Archipelago account, ignore this email and nothing will change. Do not forward this link: anyone who has it can confirm this address.',
  },
  uk: {
    subject: 'Підтвердьте свою електронну адресу',
    intro:
      'Перейдіть за посиланням нижче, щоб підтвердити електронну адресу свого облікового запису Archipelago.',
    htmlIntro:
      'Натисніть кнопку нижче, щоб підтвердити електронну адресу свого облікового запису Archipelago.',
    button: 'Підтвердити адресу',
    expiry:
      'Посилання дійсне 24 години, і ним можна скористатися лише один раз. Якщо термін дії минув, запросіть нове посилання на сторінці «Обліковий запис».',
    fallback:
      'Якщо кнопка не працює, скопіюйте це посилання в адресний рядок браузера:',
    security:
      'Якщо ви не створювали обліковий запис Archipelago, просто проігноруйте цей лист — нічого не зміниться. Не пересилайте це посилання: будь-хто, у кого воно є, зможе підтвердити цю адресу.',
  },
};

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]!);

export function verificationLink(
  webBaseUrl: string,
  locale: OutboxLocale,
  token: string,
): string {
  const url = new URL(`/${locale}/verify-email`, webBaseUrl);
  url.searchParams.set('token', token);
  return url.toString();
}

/** The only dynamic value is the link; it is HTML-escaped where it enters the markup. */
export function verificationEmail(
  locale: OutboxLocale,
  link: string,
): VerificationEmail {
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
