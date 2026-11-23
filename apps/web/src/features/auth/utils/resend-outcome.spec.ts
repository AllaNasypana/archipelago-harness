import { getMessages } from '@/features/i18n';
import { toResendOutcome, toResendToast } from './resend-outcome';

describe('toResendOutcome', () => {
  it('maps email_already_verified (AC-2)', () => {
    expect(toResendOutcome({ code: 'email_already_verified' }, null)).toEqual({
      kind: 'already_verified',
    });
  });

  it.each([
    ['60', 60],
    ['1', 1],
    ['5', 5],
    [null, null],
    ['0', null],
    ['abc', null],
    ['1.5', null],
    ['', null],
  ])('maps rate_limited with Retry-After %j to seconds %s (AC-3)', (retryAfter, seconds) => {
    expect(toResendOutcome({ code: 'rate_limited' }, retryAfter)).toEqual({
      kind: 'rate_limited',
      seconds,
    });
  });

  it.each([
    ['an unexpected code', { code: 'unexpected' }],
    ['a session code (handled by the redirect, not here)', { code: 'session_expired' }],
    ['an empty object', {}],
    ['null', null],
    ['an array', []],
    ['a string', 'x'],
    ['a non-string code', { code: 429 }],
  ])('maps %s to unexpected (AC-2)', (_name, body) => {
    expect(toResendOutcome(body, '60')).toEqual({ kind: 'unexpected' });
  });
});

describe('toResendToast', () => {
  it.each([
    ['en', 'Please wait before requesting another email.'],
    ['uk', 'Зачекайте, перш ніж запитувати ще один лист.'],
  ] as const)(
    'gives a warning %s toast with no number for a known wait (AC-3)',
    (locale, title) => {
      const content = toResendToast({ kind: 'rate_limited', seconds: 42 }, getMessages(locale));

      expect(content).toEqual({ tone: 'warning', title });
      expect(JSON.stringify(content)).not.toMatch(/\d/);
    },
  );

  it.each([
    ['en', 'Please wait a moment before trying again.'],
    ['uk', 'Зачекайте трохи і спробуйте знову.'],
  ] as const)(
    'adds the wait-unknown description %s when there is no usable wait (AC-3)',
    (locale, description) => {
      expect(toResendToast({ kind: 'rate_limited', seconds: null }, getMessages(locale))).toEqual({
        tone: 'warning',
        title: getMessages(locale).account.resend.rateLimitedTitle,
        description,
      });
    },
  );

  it.each([
    ['en', 'Your email is already verified.'],
    ['uk', 'Вашу електронну адресу вже підтверджено.'],
  ] as const)('gives an info %s toast for already verified (AC-2)', (locale, title) => {
    expect(toResendToast({ kind: 'already_verified' }, getMessages(locale))).toEqual({
      tone: 'info',
      title,
    });
  });

  it.each(['en', 'uk'] as const)('gives the destructive unexpected %s toast (AC-2)', (locale) => {
    const messages = getMessages(locale);

    expect(toResendToast({ kind: 'unexpected' }, messages)).toEqual({
      tone: 'destructive',
      title: messages.errors.unexpected,
    });
  });

  it.each([{ kind: 'sent' }, { kind: 'session_ended' }] as const)(
    'gives no toast for %j (AC-2, AC-6)',
    (outcome) => {
      expect(toResendToast(outcome, getMessages('en'))).toBeNull();
    },
  );
});
