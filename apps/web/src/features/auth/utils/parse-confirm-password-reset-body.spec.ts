import { parseConfirmPasswordResetBody } from './parse-confirm-password-reset-body';

const TOKEN = 'tok-SECRET_123';
const valid = { token: TOKEN, password: 'Abcdef1!', passwordConfirmation: 'Abcdef1!' };

describe('parseConfirmPasswordResetBody success (AC-6)', () => {
  it('rebuilds the body from token, password and passwordConfirmation only', () => {
    expect(parseConfirmPasswordResetBody({ ...valid, userId: 'u', locale: 'uk' })).toEqual({
      ok: true,
      data: valid,
    });
  });

  it('trims nothing', () => {
    const body = { token: ' a ', password: ' Abcdef1! ', passwordConfirmation: ' Abcdef1! ' };

    expect(parseConfirmPasswordResetBody(body)).toEqual({ ok: true, data: body });
  });
});

describe('parseConfirmPasswordResetBody token (D3, AC-6)', () => {
  it.each([
    ['missing', undefined],
    ['a number', 5],
    ['empty', ''],
    ['1025 units', 'a'.repeat(1025)],
  ])('answers link_invalid for a token that is %s', (_name, token) => {
    expect(parseConfirmPasswordResetBody({ ...valid, token })).toEqual({
      ok: false,
      kind: 'link_invalid',
    });
  });

  it('answers link_invalid even when the passwords are invalid too', () => {
    expect(
      parseConfirmPasswordResetBody({ token: '', password: 'abc', passwordConfirmation: 'x' }),
    ).toEqual({ ok: false, kind: 'link_invalid' });
  });
});

describe('parseConfirmPasswordResetBody validation (D3, AC-6)', () => {
  it.each([
    ['null', null],
    ['an array', [valid]],
    ['a string', 'text'],
    ['undefined', undefined],
  ])('answers validation_failed without fieldErrors for %s', (_name, json) => {
    expect(parseConfirmPasswordResetBody(json)).toEqual({
      ok: false,
      kind: 'validation_failed',
      error: { code: 'validation_failed' },
    });
  });

  it('reports the first code of a bad password under password', () => {
    expect(
      parseConfirmPasswordResetBody({ ...valid, password: 'abc', passwordConfirmation: 'abc' }),
    ).toEqual({
      ok: false,
      kind: 'validation_failed',
      error: { code: 'validation_failed', fieldErrors: { password: ['min_length'] } },
    });
  });

  it('reports a mismatch under passwordConfirmation', () => {
    expect(parseConfirmPasswordResetBody({ ...valid, passwordConfirmation: 'Abcdef1?' })).toEqual({
      ok: false,
      kind: 'validation_failed',
      error: {
        code: 'validation_failed',
        fieldErrors: { passwordConfirmation: ['matches_password'] },
      },
    });
  });

  it('reports both fields at once', () => {
    expect(
      parseConfirmPasswordResetBody({ ...valid, password: 'abc', passwordConfirmation: 'abd' }),
    ).toEqual({
      ok: false,
      kind: 'validation_failed',
      error: {
        code: 'validation_failed',
        fieldErrors: { password: ['min_length'], passwordConfirmation: ['matches_password'] },
      },
    });
  });

  it('reports a missing password as is_string', () => {
    const withoutPassword = { token: TOKEN, passwordConfirmation: 'Abcdef1!' };

    expect(parseConfirmPasswordResetBody(withoutPassword)).toEqual({
      ok: false,
      kind: 'validation_failed',
      error: { code: 'validation_failed', fieldErrors: { password: ['is_string'] } },
    });
  });
});
