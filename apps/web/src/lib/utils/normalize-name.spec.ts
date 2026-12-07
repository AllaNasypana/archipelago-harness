import { normalizeName } from './normalize-name';

describe('normalizeName', () => {
  it.each([
    ['composes to NFC (Latin)', 'Café', 'Café'],
    ['composes to NFC (Cyrillic)', 'Йога', 'Йога'],
    ['collapses a space run', 'Health    Plan', 'Health Plan'],
    ['turns a tab into a space', 'Health\tPlan', 'Health Plan'],
    ['turns a line feed into a space', 'Health\nPlan', 'Health Plan'],
    ['turns NBSP into a space', 'Health Plan', 'Health Plan'],
    ['mixes whitespace kinds into one space', 'a \t\n  b', 'a b'],
    ['trims both ends', '  Health  ', 'Health'],
    ['trims a leading BOM', '﻿Al', 'Al'],
    ['trims tab and line feed at the ends', '\t\nAl\n\t', 'Al'],
    ['keeps an already normal name', 'Health Plan', 'Health Plan'],
    ['keeps case and apostrophes', 'Здоров’я', 'Здоров’я'],
    ['returns an empty string for blanks', ' \t\n ', ''],
  ])('%s (AC-2)', (_name, value, expected) => {
    expect(normalizeName(value)).toBe(expected);
  });
});
