import { meetsPasswordPolicy } from './password-policy.js';

describe('meetsPasswordPolicy (BR-002, D-01-11 (2))', () => {
  it.each([
    ['Abcdef1!', 'all four classes'],
    ['Abcdef1 ', 'a space is the special character'],
    ['Абвгде1!', 'Cyrillic upper and lower case'],
    ['Abcdef1\ud800', 'a lone surrogate is special'],
    ['Abc1😀xy', 'an emoji is special'],
  ])('accepts %j (%s) (AC-2)', (value) => {
    expect(meetsPasswordPolicy(value)).toBe(true);
  });

  it.each([
    ['abcdef1!', 'no upper case'],
    ['ABCDEF1!', 'no lower case'],
    ['Abcdefg!', 'no digit'],
    ['Abcdef12', 'no special character'],
    ['Abcdef١!', 'an Arabic-Indic digit is not [0-9]'],
    ['Abcdef1²', '² is \\p{N}, not special'],
    ['', 'empty'],
  ])('rejects %j (%s), each missing class alone (AC-2)', (value) => {
    expect(meetsPasswordPolicy(value)).toBe(false);
  });

  it('does not check the length: a 7-unit value with all four classes passes (AC-2)', () => {
    expect(meetsPasswordPolicy('Abcde1!')).toBe(true);
  });
});
