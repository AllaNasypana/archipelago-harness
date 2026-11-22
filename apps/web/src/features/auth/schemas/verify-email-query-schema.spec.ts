import { verifyEmailQuerySchema } from './verify-email-query-schema';

const parse = (token: unknown) => verifyEmailQuerySchema.parse({ token }).token;

describe('verifyEmailQuerySchema', () => {
  it.each([
    ['a 43-char base64url token with - and _', `${'a-_'.repeat(14)}ab_`],
    ['one character', 'x'],
    ['2000 characters', 'a'.repeat(2000)],
    ['leading and trailing spaces', ' abc '],
    ['non-ASCII text', 'токен'],
  ])('keeps %s unchanged (AC-1)', (_name, token) => {
    expect(parse(token)).toBe(token);
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['repeated (array)', ['a', 'b']],
    ['a single-element array', ['a']],
    ['a number', 42],
    ['null', null],
  ])('turns a %s token into undefined (AC-2)', (_name, token) => {
    expect(parse(token)).toBeUndefined();
  });

  it('accepts an empty query (AC-2)', () => {
    expect(verifyEmailQuerySchema.parse({}).token).toBeUndefined();
  });

  it('strips other keys (AC-7)', () => {
    expect(verifyEmailQuerySchema.parse({ token: 'a', returnTo: '/en/goals' })).toEqual({
      token: 'a',
    });
  });
});
