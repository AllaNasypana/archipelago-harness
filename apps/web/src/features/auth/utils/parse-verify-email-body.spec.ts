import { parseVerifyEmailBody } from './parse-verify-email-body';

describe('parseVerifyEmailBody', () => {
  it.each([
    ['a token', { token: 'abc' }, { token: 'abc' }],
    ['an empty token (NestJS decides)', { token: '' }, { token: '' }],
    ['a Unicode token unchanged', { token: ' токен ' }, { token: ' токен ' }],
    ['extra keys dropped', { token: 'abc', userId: 'u', email: 'a@b.c' }, { token: 'abc' }],
  ])('rebuilds {token} from %s (AC-3)', (_name, json, expected) => {
    expect(parseVerifyEmailBody(json)).toEqual(expected);
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['an array', [{ token: 'a' }]],
    ['an empty object', {}],
    ['a numeric token', { token: 42 }],
    ['a null token', { token: null }],
    ['a string body', 'abc'],
  ])('returns null for %s (AC-3, AC-7)', (_name, json) => {
    expect(parseVerifyEmailBody(json)).toBeNull();
  });
});
