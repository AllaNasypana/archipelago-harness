import {
  verificationEmail,
  verificationLink,
  type VerificationEmail,
} from './verification-email.js';

describe('verificationLink', () => {
  it('builds <origin>/<locale>/verify-email?token=<token> (AC-1)', () => {
    expect(verificationLink('http://localhost:3000', 'uk', 'abc')).toBe(
      'http://localhost:3000/uk/verify-email?token=abc',
    );
    expect(verificationLink('https://app.example.com', 'en', 'abc')).toBe(
      'https://app.example.com/en/verify-email?token=abc',
    );
  });

  it('leaves a base64url token unchanged (AC-1, AC-3)', () => {
    const token = 'Ab-_Cd09'.repeat(5) + 'Abc';

    expect(verificationLink('https://app.example.com', 'en', token)).toBe(
      `https://app.example.com/en/verify-email?token=${token}`,
    );
  });

  it('percent-encodes a value with reserved characters (AC-1)', () => {
    const link = verificationLink('https://app.example.com', 'en', 'a&b+c');

    expect(new URL(link).searchParams.get('token')).toBe('a&b+c');
    expect(link).not.toContain('a&b');
  });
});

const LINK = 'https://app.example.com/en/verify-email?token=Tok-en_123';
const UK_LINK = 'https://app.example.com/uk/verify-email?token=Tok-en_123';

describe('verificationEmail', () => {
  describe('en', () => {
    let email: VerificationEmail;
    beforeEach(() => {
      email = verificationEmail('en', LINK);
    });

    it('uses the approved subject (AC-1)', () => {
      expect(email.subject).toBe('Confirm your email address');
    });

    it('has the approved text with the link, the expiry and the security note (AC-1)', () => {
      expect(email.text).toContain('Confirm your email address');
      expect(email.text).toContain(
        'Open the link below to confirm the email address of your Archipelago account.',
      );
      expect(email.text).toContain(LINK);
      expect(email.text).toContain(
        'This link expires in 24 hours and can be used only once. If it has expired, you can request a new one from your Account page.',
      );
      expect(email.text).toContain(
        'If you did not create an Archipelago account, ignore this email and nothing will change. Do not forward this link: anyone who has it can confirm this address.',
      );
    });

    it('has an HTML document with lang, the CTA, the fallback link and the security note (AC-1)', () => {
      expect(email.html).toContain('<html lang="en"');
      expect(email.html).toContain('<h1');
      expect(email.html).toContain('Confirm your email address');
      expect(email.html).toContain(`href="${LINK}"`);
      expect(email.html).toContain('Verify email');
      expect(email.html).toContain(
        'If the button does not work, copy this link into your browser:',
      );
      expect(email.html.split(LINK).length - 1).toBeGreaterThanOrEqual(2);
      expect(email.html).toContain(
        'Do not forward this link: anyone who has it can confirm this address.',
      );
    });
  });

  describe('uk', () => {
    let email: VerificationEmail;
    beforeEach(() => {
      email = verificationEmail('uk', UK_LINK);
    });

    it('uses the approved subject (AC-1)', () => {
      expect(email.subject).toBe('Підтвердьте свою електронну адресу');
    });

    it('has the approved text with the link, the expiry and the security note (AC-1)', () => {
      expect(email.text).toContain('Підтвердьте свою електронну адресу');
      expect(email.text).toContain(
        'Перейдіть за посиланням нижче, щоб підтвердити електронну адресу свого облікового запису Archipelago.',
      );
      expect(email.text).toContain(UK_LINK);
      expect(email.text).toContain(
        'Посилання дійсне 24 години, і ним можна скористатися лише один раз. Якщо термін дії минув, запросіть нове посилання на сторінці «Обліковий запис».',
      );
      expect(email.text).toContain(
        'Не пересилайте це посилання: будь-хто, у кого воно є, зможе підтвердити цю адресу.',
      );
    });

    it('has an HTML document with lang, the CTA, the fallback link and the security note (AC-1)', () => {
      expect(email.html).toContain('<html lang="uk"');
      expect(email.html).toContain(`href="${UK_LINK}"`);
      expect(email.html).toContain('Підтвердити адресу');
      expect(email.html).toContain(
        'Якщо кнопка не працює, скопіюйте це посилання в адресний рядок браузера:',
      );
      expect(email.html.split(UK_LINK).length - 1).toBeGreaterThanOrEqual(2);
      expect(email.html).toContain(
        'Не пересилайте це посилання: будь-хто, у кого воно є, зможе підтвердити цю адресу.',
      );
    });
  });

  describe.each(['en', 'uk'] as const)(
    '%s HTML restrictions (AC-1)',
    (locale) => {
      const link = `https://app.example.com/${locale}/verify-email?token=Tok-en_123`;
      let html: string;
      beforeEach(() => {
        html = verificationEmail(locale, link).html;
      });

      it('has no image, external stylesheet, script or tracking element', () => {
        expect(html).not.toMatch(/<img/i);
        expect(html).not.toMatch(/<link/i);
        expect(html).not.toMatch(/<script/i);
        expect(html).not.toMatch(/@import/i);
        expect(html).not.toMatch(/url\(/i);
      });

      it('contains no http(s) URL other than the verification link', () => {
        const urls = html.match(/https?:\/\/[^\s"'<>]+/g) ?? [];

        expect(urls.length).toBeGreaterThan(0);
        expect(new Set(urls)).toEqual(new Set([link]));
      });
    },
  );

  it('HTML-escapes the link where it is inserted into HTML and keeps it raw in the text (AC-1)', () => {
    const link = 'https://app.example.com/en/verify-email?token=a"b<c>d&e\'f';

    const { html, text } = verificationEmail('en', link);

    expect(html).toContain(
      'https://app.example.com/en/verify-email?token=a&quot;b&lt;c&gt;d&amp;e&#39;f',
    );
    expect(html).not.toContain('a"b');
    expect(html).not.toContain('<c>');
    expect(text).toContain(link);
  });
});
