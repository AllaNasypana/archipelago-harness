import {
  passwordResetEmail,
  passwordResetLink,
} from './password-reset-email.js';

describe('passwordResetLink (AC-3, D-01-29)', () => {
  it('builds <origin>/<locale>/reset-password?token=<token> (AC-3)', () => {
    expect(passwordResetLink('https://app.example', 'uk', 't')).toBe(
      'https://app.example/uk/reset-password?token=t',
    );
    expect(passwordResetLink('http://localhost:3000', 'en', 't')).toBe(
      'http://localhost:3000/en/reset-password?token=t',
    );
  });

  it('leaves a base64url token unchanged (AC-3)', () => {
    const token = 'Ab-_Cd09'.repeat(5) + 'Abc';

    expect(passwordResetLink('https://app.example', 'en', token)).toBe(
      `https://app.example/en/reset-password?token=${token}`,
    );
  });

  it('percent-encodes a token with +, / and = (AC-3)', () => {
    const link = passwordResetLink('https://app.example', 'en', 'a+b/c=');

    expect(link).not.toContain('a+b/c=');
    expect(new URL(link).searchParams.get('token')).toBe('a+b/c=');
  });
});

const COPY = {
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
} as const;

describe.each(['en', 'uk'] as const)(
  'passwordResetEmail %s (AC-3)',
  (locale) => {
    const copy = COPY[locale];
    const link = `https://app.example.com/${locale}/reset-password?token=Tok-en_123`;

    it('uses the approved subject (AC-3)', () => {
      expect(passwordResetEmail(locale, link).subject).toBe(copy.subject);
    });

    it('has the approved text with the raw link, the expiry and the security note (AC-3)', () => {
      const { text } = passwordResetEmail(locale, link);

      expect(text).toContain(copy.subject);
      expect(text).toContain(copy.intro);
      expect(text).toContain(link);
      expect(text).toContain(copy.expiry);
      expect(text).toContain(copy.security);
    });

    it('has an HTML document with lang, the CTA, the fallback link and the approved copy (AC-3)', () => {
      const { html } = passwordResetEmail(locale, link);

      expect(html).toContain(`<html lang="${locale}"`);
      expect(html).toContain('<h1');
      expect(html).toContain(copy.subject);
      expect(html).toContain(copy.htmlIntro);
      expect(html).toContain(`href="${link}"`);
      expect(html).toContain(copy.button);
      expect(html).toContain(copy.expiry);
      expect(html).toContain(copy.fallback);
      expect(html.split(link).length - 1).toBeGreaterThanOrEqual(2);
      expect(html).toContain(copy.security);
    });

    it('has no image, external stylesheet, script, tracking element or foreign URL (AC-3)', () => {
      const { html } = passwordResetEmail(locale, link);

      expect(html).not.toMatch(/<img/i);
      expect(html).not.toMatch(/<link/i);
      expect(html).not.toMatch(/<script/i);
      expect(html).not.toMatch(/@import/i);
      expect(html).not.toMatch(/url\(/i);
      expect(new Set(html.match(/https?:\/\/[^\s"'<>]+/g) ?? [])).toEqual(
        new Set([link]),
      );
    });

    it('HTML-escapes the link where it enters the markup and keeps it raw in the text (AC-3)', () => {
      const unsafe = `https://app.example.com/${locale}/reset-password?token=a"b<c>d&e'f`;

      const { html, text } = passwordResetEmail(locale, unsafe);

      expect(html).toContain(
        `https://app.example.com/${locale}/reset-password?token=a&quot;b&lt;c&gt;d&amp;e&#39;f`,
      );
      expect(html).not.toContain('a"b');
      expect(html).not.toContain('<c>');
      expect(text).toContain(unsafe);
    });
  },
);
