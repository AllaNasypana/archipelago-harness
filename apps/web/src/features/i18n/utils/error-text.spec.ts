import { errorText } from './error-text';
import { getMessages } from './messages';

describe('errorText', () => {
  it.each([
    ['en', 'This field is required.'],
    ['uk', "Це поле обов'язкове."],
  ] as const)('returns the %s text of a known code (AC-7)', (locale, text) => {
    expect(errorText(getMessages(locale), 'is_not_empty')).toBe(text);
  });

  it.each([
    ['en', 'Something went wrong. Please try again.'],
    ['uk', 'Щось пішло не так. Спробуйте ще раз.'],
  ] as const)('falls back to the %s unexpected text for is_string (AC-7)', (locale, text) => {
    expect(errorText(getMessages(locale), 'is_string')).toBe(text);
  });

  it('falls back to the unexpected text for an unknown code (AC-7)', () => {
    expect(errorText(getMessages('en'), 'no_such_code')).toBe(
      'Something went wrong. Please try again.',
    );
  });
});
