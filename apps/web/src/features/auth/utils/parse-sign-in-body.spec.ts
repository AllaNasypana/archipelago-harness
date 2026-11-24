import { parseSignInBody } from './parse-sign-in-body';

describe('parseSignInBody', () => {
  it.each([
    ['undefined', undefined],
    ['null', null],
    ['an array', []],
    ['a string', 'x'],
    ['a number', 42],
  ])('returns validation_failed with no fieldErrors for %s (AC-7c)', (_name, json) => {
    expect(parseSignInBody(json)).toEqual({ ok: false, error: { code: 'validation_failed' } });
  });

  it('reports is_string per missing field for {} (AC-7c)', () => {
    expect(parseSignInBody({})).toEqual({
      ok: false,
      error: {
        code: 'validation_failed',
        fieldErrors: { email: ['is_string'], password: ['is_string'] },
      },
    });
  });

  it('reports is_string only for the non-string email (AC-7c)', () => {
    expect(parseSignInBody({ email: 1, password: 'x' })).toEqual({
      ok: false,
      error: { code: 'validation_failed', fieldErrors: { email: ['is_string'] } },
    });
  });

  it('rebuilds the data from email (trimmed) and password only (AC-7c)', () => {
    const result = parseSignInBody({ email: '  a  ', password: ' p ', extra: 1 });

    expect(result).toEqual({ ok: true, data: { email: 'a', password: ' p ' } });
    expect(Object.keys((result as { data: object }).data)).toEqual(['email', 'password']);
  });
});
