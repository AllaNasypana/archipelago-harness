import { toRegisterFailure } from './register-failure';

describe('toRegisterFailure', () => {
  it('maps email_already_registered with its fieldErrors by code (AC-3)', () => {
    expect(
      toRegisterFailure(
        { code: 'email_already_registered', fieldErrors: { email: ['email_already_registered'] } },
        null,
      ),
    ).toEqual({ kind: 'field_errors', fieldErrors: { email: ['email_already_registered'] } });
  });

  it('maps validation_failed with fieldErrors of the five fields (AC-3)', () => {
    const fieldErrors = {
      fullName: ['min_length'],
      email: ['is_email'],
      password: ['password_policy'],
      passwordConfirmation: ['matches_password'],
      acceptTerms: ['equals'],
    };

    expect(toRegisterFailure({ code: 'validation_failed', fieldErrors }, null)).toEqual({
      kind: 'field_errors',
      fieldErrors,
    });
  });

  it('drops unknown field names and keeps the known ones (AC-3)', () => {
    expect(
      toRegisterFailure(
        { code: 'validation_failed', fieldErrors: { email: ['is_email'], role: ['x'] } },
        null,
      ),
    ).toEqual({ kind: 'field_errors', fieldErrors: { email: ['is_email'] } });
  });

  it.each([
    ['only unknown fields', { code: 'validation_failed', fieldErrors: { role: ['x'] } }],
    ['codes that are not an array', { code: 'validation_failed', fieldErrors: { email: 'x' } }],
    ['codes that are not strings', { code: 'validation_failed', fieldErrors: { email: [1] } }],
    ['no fieldErrors', { code: 'validation_failed' }],
    ['empty fieldErrors', { code: 'validation_failed', fieldErrors: {} }],
    ['a 409 without fieldErrors', { code: 'email_already_registered' }],
    ['an unknown code', { code: 'whatever' }],
    ['no code', { fieldErrors: { email: ['x'] } }],
  ])('maps %s to unexpected (AC-3, AC-6)', (_name, body) => {
    expect(toRegisterFailure(body, null)).toEqual({ kind: 'unexpected' });
  });

  it.each([
    ['null', null],
    ['a string', 'x'],
    ['an array', []],
    ['undefined', undefined],
  ])('maps %s body to unexpected (AC-6)', (_name, body) => {
    expect(toRegisterFailure(body, null)).toEqual({ kind: 'unexpected' });
  });

  it.each([
    ['7', 7],
    [null, null],
    ['junk', null],
    ['0', null],
  ])('maps rate_limited with Retry-After %j to %j seconds (AC-6)', (retryAfter, seconds) => {
    expect(toRegisterFailure({ code: 'rate_limited' }, retryAfter)).toEqual({
      kind: 'rate_limited',
      seconds,
    });
  });

  it('maps session_not_established by code (AC-5)', () => {
    expect(toRegisterFailure({ code: 'session_not_established' }, null)).toEqual({
      kind: 'session_not_established',
    });
  });
});
