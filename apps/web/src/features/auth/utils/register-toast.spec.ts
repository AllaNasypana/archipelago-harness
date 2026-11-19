import { getMessages } from '@/features/i18n';
import { registerToastOf } from './register-toast';

describe('registerToastOf', () => {
  it.each([0, 3, 30])(
    'gives a warning toast with the title only for Retry-After %s seconds (AC-6)',
    (seconds) => {
      const content = registerToastOf({ kind: 'rate_limited', seconds }, getMessages('en'));

      expect(content).toEqual({ tone: 'warning', title: 'Too many registration attempts.' });
      expect(content).not.toHaveProperty('description');
      expect(JSON.stringify(content)).not.toMatch(/\d/);
    },
  );

  it.each([
    ['en', 'Too many registration attempts.', 'Please wait a moment before trying again.'],
    ['uk', 'Забагато спроб реєстрації.', 'Зачекайте трохи і спробуйте знову.'],
  ] as const)(
    'adds the %s wait-a-moment description when seconds are unknown (AC-6)',
    (locale, title, description) => {
      expect(registerToastOf({ kind: 'rate_limited', seconds: null }, getMessages(locale))).toEqual(
        {
          tone: 'warning',
          title,
          description,
        },
      );
    },
  );

  it('gives a destructive toast with the unexpected text (AC-6)', () => {
    const messages = getMessages('en');

    expect(registerToastOf({ kind: 'unexpected' }, messages)).toEqual({
      tone: 'destructive',
      title: messages.errors.unexpected,
    });
  });

  it('gives no toast for field errors (AC-3)', () => {
    expect(
      registerToastOf(
        { kind: 'field_errors', fieldErrors: { email: ['email_already_registered'] } },
        getMessages('en'),
      ),
    ).toBeNull();
  });

  it('gives no toast for session_not_established (AC-5)', () => {
    expect(registerToastOf({ kind: 'session_not_established' }, getMessages('en'))).toBeNull();
  });
});
