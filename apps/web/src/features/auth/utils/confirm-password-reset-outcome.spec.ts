import { toConfirmPasswordResetFailure } from './confirm-password-reset-outcome';

describe('toConfirmPasswordResetFailure', () => {
  it('maps password_reset_link_expired to link_expired (AC-3)', () => {
    expect(toConfirmPasswordResetFailure({ code: 'password_reset_link_expired' })).toEqual({
      kind: 'link_expired',
    });
  });

  it('maps password_reset_link_invalid to link_invalid (AC-3)', () => {
    expect(toConfirmPasswordResetFailure({ code: 'password_reset_link_invalid' })).toEqual({
      kind: 'link_invalid',
    });
  });

  it.each([
    [
      'both fields',
      { password: ['min_length'], passwordConfirmation: ['matches_password'] },
      { password: ['min_length'], passwordConfirmation: ['matches_password'] },
    ],
    [
      'password only',
      { password: ['password_policy', 'min_length'] },
      { password: ['password_policy', 'min_length'] },
    ],
    [
      'confirmation only',
      { passwordConfirmation: ['matches_password'] },
      { passwordConfirmation: ['matches_password'] },
    ],
    [
      'a token key beside password (only the two keys are kept)',
      { token: ['is_not_empty'], password: ['min_length'] },
      { password: ['min_length'] },
    ],
  ])('maps validation_failed with %s to field_errors (AC-1)', (_name, fieldErrors, expected) => {
    expect(toConfirmPasswordResetFailure({ code: 'validation_failed', fieldErrors })).toEqual({
      kind: 'field_errors',
      fieldErrors: expected,
    });
  });

  it.each([
    ['no fieldErrors', { code: 'validation_failed' }],
    ['null fieldErrors', { code: 'validation_failed', fieldErrors: null }],
    ['an array fieldErrors', { code: 'validation_failed', fieldErrors: [] }],
    ['only a token key', { code: 'validation_failed', fieldErrors: { token: ['is_not_empty'] } }],
    ['codes that are not strings', { code: 'validation_failed', fieldErrors: { password: [1] } }],
    ['codes that are not an array', { code: 'validation_failed', fieldErrors: { password: 'x' } }],
    ['unexpected', { code: 'unexpected' }],
    ['rate_limited', { code: 'rate_limited' }],
    ['an unknown code', { code: 'something_else' }],
    ['a body without code', {}],
    ['null', null],
    ['an array', [{ code: 'password_reset_link_expired' }]],
    ['a string', 'password_reset_link_expired'],
    ['undefined', undefined],
  ])('maps %s to unexpected (AC-3, AC-4)', (_name, body) => {
    expect(toConfirmPasswordResetFailure(body)).toEqual({ kind: 'unexpected' });
  });
});
