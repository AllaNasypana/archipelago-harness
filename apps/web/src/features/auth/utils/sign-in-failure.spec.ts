import { getMessages } from '@/features/i18n';
import { errorText, toSignInFailure } from './sign-in-failure';

describe('toSignInFailure', () => {
  it('maps invalid_credentials by code (AC-3)', () => {
    expect(toSignInFailure(401, { code: 'invalid_credentials' }, null)).toEqual({
      kind: 'invalid_credentials',
    });
  });

  it('maps rate_limited with a Retry-After of 30 to 30 seconds (AC-4)', () => {
    expect(toSignInFailure(429, { code: 'rate_limited' }, '30')).toEqual({
      kind: 'rate_limited',
      seconds: 30,
    });
  });

  it.each([null, '0'])(
    'maps rate_limited with Retry-After %j to unknown seconds (AC-4)',
    (value) => {
      expect(toSignInFailure(429, { code: 'rate_limited' }, value)).toEqual({
        kind: 'rate_limited',
        seconds: null,
      });
    },
  );

  it('maps validation_failed with fieldErrors (AC-6)', () => {
    expect(
      toSignInFailure(
        400,
        { code: 'validation_failed', fieldErrors: { email: ['max_length'] } },
        null,
      ),
    ).toEqual({ kind: 'validation_failed', fieldErrors: { email: ['max_length'] } });
  });

  it.each([
    ['validation_failed without fieldErrors', 400, { code: 'validation_failed' }],
    ['an unknown code', 500, { code: 'whatever' }],
    ['a non-object body', 500, 'oops'],
    ['a null body', 500, null],
  ])('maps %s to unexpected (AC-6)', (_name, status, body) => {
    expect(toSignInFailure(status, body, null)).toEqual({ kind: 'unexpected' });
  });

  it('decides by code, not by status: a 401 with another code is unexpected (AC-3)', () => {
    expect(toSignInFailure(401, { code: 'session_invalid' }, null)).toEqual({ kind: 'unexpected' });
  });
});

describe('errorText', () => {
  it('returns the text of a known code (AC-6)', () => {
    expect(errorText(getMessages('en'), 'is_not_empty')).toBe('This field is required.');
  });

  it('falls back to the unexpected text for an unknown code such as is_string (AC-6)', () => {
    expect(errorText(getMessages('en'), 'is_string')).toBe(
      'Something went wrong. Please try again.',
    );
  });
});
