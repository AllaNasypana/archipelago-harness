import { getMessages } from '@/features/i18n';
import type { SignInFailure } from '../types';
import { toastOf } from './sign-in-toast';

describe('toastOf', () => {
  it.each([
    ['en', 'Invalid email or password.'],
    ['uk', 'Неправильна електронна пошта або пароль.'],
  ] as const)('gives a destructive %s toast for invalid credentials (AC-4)', (locale, title) => {
    expect(toastOf({ kind: 'invalid_credentials' }, getMessages(locale))).toEqual({
      tone: 'destructive',
      title,
    });
  });

  it('gives a destructive toast with the unexpected text (AC-4)', () => {
    const messages = getMessages('en');

    expect(toastOf({ kind: 'unexpected' }, messages)).toEqual({
      tone: 'destructive',
      title: messages.errors.unexpected,
    });
  });

  it.each([0, 3, 30])(
    'gives a warning toast without a description for Retry-After %s seconds (AC-6)',
    (seconds) => {
      const messages = getMessages('en');

      const content = toastOf({ kind: 'rate_limited', seconds }, messages);

      expect(content).toEqual({ tone: 'warning', title: 'Too many sign-in attempts.' });
      expect(content).not.toHaveProperty('description');
      expect(JSON.stringify(content)).not.toMatch(/\d/);
    },
  );

  it.each([
    ['en', 'Too many sign-in attempts.', 'Please wait a moment before trying again.'],
    ['uk', 'Забагато спроб входу.', getMessages('uk').auth.signIn.rateLimitedWaitUnknown],
  ] as const)(
    'adds the %s wait-a-moment description when seconds are unknown (AC-6)',
    (locale, title, description) => {
      expect(toastOf({ kind: 'rate_limited', seconds: null }, getMessages(locale))).toEqual({
        tone: 'warning',
        title,
        description,
      });
    },
  );

  it('gives no toast for field errors (AC-4)', () => {
    const failure: SignInFailure = {
      kind: 'validation_failed',
      fieldErrors: { email: ['required'] },
    };

    expect(toastOf(failure, getMessages('en'))).toBeNull();
  });
});
