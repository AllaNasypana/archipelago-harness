import { parsePasswordResetBody } from './parse-password-reset-body';

describe('parsePasswordResetBody (AC-7)', () => {
  it.each([
    ['undefined', undefined],
    ['null', null],
    ['an array', []],
    ['a string', 'x'],
    ['a number', 42],
  ])('returns a bare validation_failed for %s', (_name, json) => {
    expect(parsePasswordResetBody(json)).toEqual({
      ok: false,
      error: { code: 'validation_failed' },
    });
  });

  it('reports is_string for the email of {}', () => {
    expect(parsePasswordResetBody({})).toEqual({
      ok: false,
      error: { code: 'validation_failed', fieldErrors: { email: ['is_string'] } },
    });
  });

  it.each([
    ['malformed', 'not-an-email', 'is_email'],
    ['non-ASCII', "ім'я@приклад.укр", 'is_email'],
    ['empty', '', 'is_email'],
  ])('reports the code under email for a %s address', (_name, email, code) => {
    expect(parsePasswordResetBody({ email, locale: 'en' })).toEqual({
      ok: false,
      error: { code: 'validation_failed', fieldErrors: { email: [code] } },
    });
  });

  it('rebuilds { email, locale } only: trimmed email, unknown keys dropped', () => {
    const result = parsePasswordResetBody({
      email: '  a@b.c ',
      locale: 'uk',
      password: 'secret',
      'X-Client-Ip': '1.2.3.4',
      xClientIp: '1.2.3.4',
    });

    expect(result).toEqual({ ok: true, data: { email: 'a@b.c', locale: 'uk' } });
    expect(Object.keys((result as { data: object }).data)).toEqual(['email', 'locale']);
  });

  it.each([
    ['fr', { email: 'a@b.c', locale: 'fr' }],
    ['a missing locale', { email: 'a@b.c' }],
  ])('falls back to en for %s', (_name, json) => {
    expect(parsePasswordResetBody(json)).toEqual({
      ok: true,
      data: { email: 'a@b.c', locale: 'en' },
    });
  });
});
