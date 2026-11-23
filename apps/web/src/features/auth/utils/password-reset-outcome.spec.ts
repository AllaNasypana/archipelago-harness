import { getMessages } from '@/features/i18n';
import { toPasswordResetFailure, toPasswordResetToast } from './password-reset-outcome';

describe('toPasswordResetFailure (AC-3, AC-6)', () => {
  it.each([
    ['30', 30],
    [null, null],
    ['0', null],
    ['abc', null],
    ['1.5', null],
  ])('maps rate_limited with Retry-After %j to %j seconds', (retryAfter, seconds) => {
    expect(toPasswordResetFailure({ code: 'rate_limited' }, retryAfter)).toEqual({
      kind: 'rate_limited',
      seconds,
    });
  });

  it('maps validation_failed with string-array email codes', () => {
    expect(
      toPasswordResetFailure(
        { code: 'validation_failed', fieldErrors: { email: ['is_email'] } },
        null,
      ),
    ).toEqual({ kind: 'validation_failed', fieldErrors: { email: ['is_email'] } });
  });

  it.each([
    ['no fieldErrors', { code: 'validation_failed' }],
    ['fieldErrors without email', { code: 'validation_failed', fieldErrors: {} }],
    ['non-string codes', { code: 'validation_failed', fieldErrors: { email: [1] } }],
    ['a non-array email', { code: 'validation_failed', fieldErrors: { email: 'x' } }],
    ['an unknown code', { code: 'origin_not_allowed' }],
    ['unexpected', { code: 'unexpected' }],
    ['no code', {}],
  ])('maps %s to unexpected', (_name, body) => {
    expect(toPasswordResetFailure(body, null)).toEqual({ kind: 'unexpected' });
  });

  it.each([
    ['null', null],
    ['a string', 'boom'],
    ['an array', [{ code: 'rate_limited' }]],
    ['undefined', undefined],
  ])('maps a non-object body (%s) to unexpected', (_name, body) => {
    expect(toPasswordResetFailure(body, '30')).toEqual({ kind: 'unexpected' });
  });
});

describe('toPasswordResetToast (AC-3, AC-6)', () => {
  it('gives a warning toast without a description when the seconds are known', () => {
    expect(toPasswordResetToast({ kind: 'rate_limited', seconds: 30 }, getMessages('en'))).toEqual({
      tone: 'warning',
      title: 'Too many reset requests.',
    });
  });

  it('adds the wait-a-moment description when the seconds are unknown', () => {
    expect(
      toPasswordResetToast({ kind: 'rate_limited', seconds: null }, getMessages('en')),
    ).toEqual({
      tone: 'warning',
      title: 'Too many reset requests.',
      description: 'Please wait a moment before trying again.',
    });
  });

  it('gives a destructive toast with the unexpected text', () => {
    const messages = getMessages('en');

    expect(toPasswordResetToast({ kind: 'unexpected' }, messages)).toEqual({
      tone: 'destructive',
      title: messages.errors.unexpected,
    });
  });

  it('returns null for validation_failed', () => {
    expect(
      toPasswordResetToast(
        { kind: 'validation_failed', fieldErrors: { email: ['is_email'] } },
        getMessages('en'),
      ),
    ).toBeNull();
  });

  it('speaks Ukrainian', () => {
    expect(toPasswordResetToast({ kind: 'rate_limited', seconds: 5 }, getMessages('uk'))).toEqual({
      tone: 'warning',
      title: 'Забагато запитів на скидання пароля.',
    });
  });
});
