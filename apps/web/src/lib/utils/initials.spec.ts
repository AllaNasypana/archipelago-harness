import { initialsOf } from './initials';

describe('initialsOf', () => {
  it.each([
    ['Олена Петренко', 'uk', 'ОП'],
    ['Олена Петренко', 'en', 'ОП'],
    ['Ada Lovelace', 'en', 'AL'],
    ['ada lovelace', 'en', 'AL'],
    ['Mary Jane Watson', 'en', 'MW'],
    ['Іван Петрович Коваленко', 'uk', 'ІК'],
    ['їжак Ґудзик', 'uk', 'ЇҐ'],
  ])(
    'takes the first letter of the first and last word of %j in %s (AC-1)',
    (name, locale, initials) => {
      expect(initialsOf(name, locale)).toBe(initials);
    },
  );

  it.each([
    ['Ada', 'A'],
    ['олена', 'О'],
  ])('gives one letter for the single word %j (AC-1)', (name, initials) => {
    expect(initialsOf(name, 'en')).toBe(initials);
  });

  it.each([
    ['  Ada   Lovelace  ', 'AL'],
    ['Ada\tLovelace', 'AL'],
    ['Ada\nLovelace', 'AL'],
    ['   Ada   ', 'A'],
  ])('ignores leading, trailing and repeated whitespace in %j (AC-1)', (name, initials) => {
    expect(initialsOf(name, 'en')).toBe(initials);
  });

  it.each([
    ['😀 Smile', '😀S'],
    ['Smile 😀', 'S😀'],
    ['𝒜da 𝒷ob', '𝒜𝒷'],
  ])(
    'keeps a surrogate pair whole as the first character of a word in %j (AC-1)',
    (name, initials) => {
      const result = initialsOf(name, 'en');

      expect(result).toBe(initials);
      expect(result).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
    },
  );

  it('uppercases with the given locale (AC-1)', () => {
    expect(initialsOf('ilker aydin', 'en')).toBe('IA');
    expect(initialsOf('ilker aydin', 'tr')).toBe('İA');
  });

  it.each([[''], ['   '], ['\t\n']])('returns an empty string for %j (AC-1)', (name) => {
    expect(initialsOf(name, 'en')).toBe('');
  });
});
