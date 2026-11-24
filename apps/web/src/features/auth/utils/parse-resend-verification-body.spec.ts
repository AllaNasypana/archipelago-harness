import { parseResendVerificationBody } from './parse-resend-verification-body';

describe('parseResendVerificationBody', () => {
  it.each([
    ['en', { locale: 'en' }],
    ['uk', { locale: 'uk' }],
  ])('keeps the supported locale %s (AC-6)', (locale, json) => {
    expect(parseResendVerificationBody(json)).toStrictEqual({ locale });
  });

  it.each([
    ['a different case', { locale: 'UK' }],
    ['an unsupported locale', { locale: 'de' }],
    ['a padded locale', { locale: ' uk ' }],
    ['a numeric locale', { locale: 1 }],
    ['a null locale', { locale: null }],
    ['an empty locale', { locale: '' }],
    ['an empty object', {}],
    ['undefined', undefined],
    ['null', null],
    ['an array', [{ locale: 'uk' }]],
    ['a string body', 'uk'],
    ['a number body', 42],
  ])('falls back to en for %s and never rejects (AC-6)', (_name, json) => {
    expect(parseResendVerificationBody(json)).toStrictEqual({ locale: 'en' });
  });

  it('rebuilds exactly { locale }: no other browser field survives (AC-6)', () => {
    expect(
      parseResendVerificationBody({ locale: 'uk', token: 'x', email: 'a@b', userId: 'u' }),
    ).toStrictEqual({ locale: 'uk' });
  });
});
