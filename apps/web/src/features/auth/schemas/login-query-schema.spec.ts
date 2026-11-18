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
