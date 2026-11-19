import { meetsPasswordPolicy, passwordChecks } from './password-checks';

const none = { length: false, uppercase: false, lowercase: false, digit: false, special: false };

describe('passwordChecks', () => {
  it('marks all five rules not met for an empty password (AC-2)', () => {
    expect(passwordChecks('')).toEqual(none);
  });

  it.each([
    ['7 units', 'a'.repeat(7), false],
    ['8 units', 'a'.repeat(8), true],
    ['128 units', 'a'.repeat(128), true],
    ['129 units', 'a'.repeat(129), false],
    ['Abc1😀xy, 8 UTF-16 units from 7 code points', 'Abc1😀xy', true],
    ['Ab1😀xy, 7 units', 'Ab1😀xy', false],
  ])('checks the length rule as 8 <= UTF-16 units <= 128: %s (AC-2)', (_name, value, expected) => {
    expect(passwordChecks(value).length).toBe(expected);
  });

  it.each([
    ['an ASCII capital', 'A', { uppercase: true }],
    ['a Cyrillic capital', 'Я', { uppercase: true }],
    ['an ASCII small letter', 'a', { lowercase: true }],
    ['a Cyrillic small letter', 'я', { lowercase: true }],
    ['an ASCII digit', '5', { digit: true }],
    ['an Arabic-Indic digit is not [0-9]', '١', {}],
    ['a superscript digit is a number, not special', '²', {}],
    ['a punctuation mark', '!', { special: true }],
    ['a space', ' ', { special: true }],
    ['an emoji', '😀', { special: true }],
    ['a lone surrogate', '\ud800', { special: true }],
  ] as const)('checks one class alone: %s (AC-2)', (_name, value, met) => {
    expect(passwordChecks(value)).toEqual({ ...none, ...met });
  });

  it('marks every rule met for Abcdef1! (AC-2)', () => {
    expect(passwordChecks('Abcdef1!')).toEqual({
      length: true,
      uppercase: true,
      lowercase: true,
      digit: true,
      special: true,
    });
  });
});

describe('meetsPasswordPolicy', () => {
  it.each([
    ['all four classes at 4 units, length is not part of it', 'Aa1!', true],
    ['all four classes at 200 units', `Aa1!${'a'.repeat(196)}`, true],
    ['no upper case', 'aa1!', false],
    ['no lower case', 'AA1!', false],
    ['no digit', 'Aaa!', false],
    ['no special character', 'Aaa1', false],
    ['empty', '', false],
  ])('%s (AC-2)', (_name, value, expected) => {
    expect(meetsPasswordPolicy(value)).toBe(expected);
  });
});
