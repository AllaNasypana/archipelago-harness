import { nameKey, normalizeName } from './name.js';

describe('normalizeName (ADR-015, D-02-08)', () => {
  it.each([
    ['composes to NFC', 'Café', 'Café'],
    ['turns a tab into a space', 'a\tb', 'a b'],
    ['turns a line break into a space', 'a\nb', 'a b'],
    ['turns NBSP into a space', 'a b', 'a b'],
    ['treats a BOM as whitespace', '﻿ab', 'ab'],
    ['collapses a run of mixed whitespace', 'a \t\n  b', 'a b'],
    ['trims both ends', '  \t ab \n ', 'ab'],
    ['keeps letter case', 'HeAlTh', 'HeAlTh'],
    ['keeps the apostrophe variant', 'Здоров’я', 'Здоров’я'],
    ['keeps NEL, which is not whitespace', 'a\u0085b', 'a\u0085b'],
    ['returns an empty string for whitespace only', ' \t\n ', ''],
  ])('%s (AC-2)', (_name, input, expected) => {
    expect(normalizeName(input)).toBe(expected);
  });
});

describe('nameKey (ADR-015)', () => {
  it('lower-cases (AC-4)', () => {
    expect(nameKey('HEALTH Plan')).toBe('health plan');
  });

  it.each([
    ['U+2019', '’'],
    ['U+02BC', 'ʼ'],
    ['U+2018', '‘'],
    ['U+0060', '`'],
  ])('maps the apostrophe %s to U+0027 (AC-4)', (_name, apostrophe) => {
    expect(nameKey(`Здоров${apostrophe}я`)).toBe("здоров'я");
  });

  it('gives one key to names that differ only by case, whitespace and apostrophe (AC-4)', () => {
    const keys = [' health ', 'Health', 'HEALTH'].map((raw) =>
      nameKey(normalizeName(raw)),
    );
    expect(new Set(keys).size).toBe(1);
    expect(nameKey(normalizeName("Здоров'я"))).toBe(
      nameKey(normalizeName('ЗДОРОВʼЯ')),
    );
  });

  it('keeps different names apart (AC-4)', () => {
    expect(nameKey('Health')).not.toBe(nameKey('Health 2'));
  });
});
