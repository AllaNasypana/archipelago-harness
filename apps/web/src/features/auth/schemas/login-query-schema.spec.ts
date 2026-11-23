import { loginQuerySchema } from './login-query-schema';

describe('loginQuerySchema signed-out', () => {
  it.each([
    ['1', '1'],
    [undefined, undefined],
    ['0', undefined],
    ['true', undefined],
    ['', undefined],
    [' 1', undefined],
    [['1', '1'], undefined],
  ])('%j → %j (AC-7)', (value, expected) => {
    expect(loginQuerySchema.parse({ 'signed-out': value })['signed-out']).toBe(expected);
  });

  it('accepts an empty query (AC-7)', () => {
    expect(loginQuerySchema.parse({})['signed-out']).toBeUndefined();
  });

  it('strips other keys such as returnTo (AC-7)', () => {
    expect(loginQuerySchema.parse({ 'signed-out': '1', returnTo: '/en/goals' })).toEqual({
      'signed-out': '1',
    });
  });
});

describe('loginQuerySchema password-updated (US-01-10-web AC-2)', () => {
  it('keeps the literal 1 and turns every other value into undefined (AC-2)', () => {
    const parsed = (value: unknown) =>
      (loginQuerySchema.parse({ 'password-updated': value }) as Record<string, unknown>)[
        'password-updated'
      ];

    expect(parsed('1')).toBe('1');
    for (const value of [undefined, '0', 'true', '', ['1', '1']]) {
      expect(parsed(value)).toBeUndefined();
    }
  });

  it('keeps both flags when both are given (AC-2)', () => {
    expect(loginQuerySchema.parse({ 'signed-out': '1', 'password-updated': '1' })).toEqual({
      'signed-out': '1',
      'password-updated': '1',
    });
  });
});
