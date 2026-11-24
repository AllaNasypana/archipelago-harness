import { hasControlCharacter } from './full-name.js';

describe('hasControlCharacter (BR-006, C4)', () => {
  it.each([
    ['\u0000', 'NUL'],
    ['\n', 'newline'],
    ['\t', 'tab'],
    ['\u007f', 'DEL'],
    ['\u0085', 'NEL, which trim() does not remove'],
    ['A\u0009B', 'a tab between letters'],
  ])('is true for %j (%s) (AC-2)', (value) => {
    expect(hasControlCharacter(value)).toBe(true);
  });

  it.each([
    ['', 'empty'],
    ['Al', 'plain letters'],
    ['A  B', 'inner spaces'],
    ['A﻿B', 'an interior BOM is Cf, not Cc'],
    ['😀', 'an astral character'],
    ['A​B', 'a zero-width space is Cf, not Cc'],
    ['A B', 'a no-break space is Zs, not Cc'],
  ])('is false for %j (%s) (AC-2)', (value) => {
    expect(hasControlCharacter(value)).toBe(false);
  });
});
