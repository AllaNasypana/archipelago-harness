import { parseRegisterBody } from './parse-register-body';

const valid = {
  fullName: 'Ada Lovelace',
  email: 'user@example.com',
  password: 'Abcdef1!',
  passwordConfirmation: 'Abcdef1!',
  acceptTerms: true,
};

describe('parseRegisterBody', () => {
  it.each([
    ['undefined', undefined],
    ['null', null],
    ['an array', []],
    ['a string', 'x'],
    ['a number', 42],
  ])('returns validation_failed with no fieldErrors for %s (AC-2)', (_name, json) => {
    expect(parseRegisterBody(json)).toEqual({ ok: false, error: { code: 'validation_failed' } });
  });

  it('reports the first code of each of the five fields for {} (AC-2)', () => {
    expect(parseRegisterBody({})).toEqual({
      ok: false,
      error: {
        code: 'validation_failed',
        fieldErrors: {
          fullName: ['is_string'],
          email: ['is_string'],
          password: ['is_string'],
          passwordConfirmation: ['is_string'],
          acceptTerms: ['equals'],
        },
      },
    });
  });

  it('keeps only the first code per field (AC-2)', () => {
    const result = parseRegisterBody({ ...valid, password: 'abc', passwordConfirmation: 'abd' });

    expect(result).toEqual({
      ok: false,
      error: {
        code: 'validation_failed',
        fieldErrors: { password: ['min_length'], passwordConfirmation: ['matches_password'] },
      },
    });
  });

  it.each([
    ['true', true, true],
    ['false', false, false],
    ['missing', undefined, false],
    ['the string "true"', 'true', false],
    ['the number 1', 1, false],
  ])('consent %s (AC-2)', (_name, value, accepted) => {
    const result = parseRegisterBody({ ...valid, acceptTerms: value });

    expect(result.ok).toBe(accepted);
    if (!accepted) {
      expect(result).toEqual({
        ok: false,
        error: { code: 'validation_failed', fieldErrors: { acceptTerms: ['equals'] } },
      });
    }
  });

  it('rebuilds the data from the seven known keys only, trimming name and email (AC-2, AC-4)', () => {
    const result = parseRegisterBody({
      ...valid,
      fullName: '  Ada  ',
      email: ' user@example.com ',
      timeZone: 'Europe/Kyiv',
      locale: 'uk',
      role: 'admin',
    });

    expect(result).toEqual({
      ok: true,
      data: {
        fullName: 'Ada',
        email: 'user@example.com',
        password: 'Abcdef1!',
        passwordConfirmation: 'Abcdef1!',
        acceptTerms: true,
        timeZone: 'Europe/Kyiv',
        locale: 'uk',
      },
    });
    expect(Object.keys((result as { data: object }).data).sort()).toEqual([
      'acceptTerms',
      'email',
      'fullName',
      'locale',
      'password',
      'passwordConfirmation',
      'timeZone',
    ]);
  });

  it('never fails for a bad timeZone or locale (AC-4)', () => {
    const result = parseRegisterBody({ ...valid, timeZone: 5, locale: 'de' });

    expect(result.ok).toBe(true);
    expect((result as { data: { timeZone?: string } }).data.timeZone).toBeUndefined();
    expect((result as { data: { locale?: string } }).data.locale).toBeUndefined();
  });
});
