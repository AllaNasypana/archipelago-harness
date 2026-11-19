// BR-006, D-01-11 (4): full name transport rule mirrored by class-validator (api) and Zod (web).
// Lengths count UTF-16 code units (`string.length`) after `String.prototype.trim`; a name may not
// contain a `\p{Cc}` control character (NEL, U+0085, is `Cc` and is not trimmed). Values are the raw
// input before any trim (ADR-004, US-01-03-api spec).
import type { VectorSet } from './sign-in.js';

export const fullNameVectors: VectorSet = {
  accept: [
    { value: 'Al', note: 'two units, the lower bound' },
    { value: '  Al  ', note: 'surrounding spaces are trimmed' },
    { value: ' Al ', note: 'trimmed to two units' },
    { value: '﻿Al', note: 'a leading BOM is whitespace for trim()' },
    { value: 'Іван Петренко', note: 'Cyrillic with an inner space' },
    { value: "O'Brien-Smith", note: 'apostrophe and hyphen' },
    { value: 'A  B', note: 'inner spaces are kept' },
    { value: '😀', note: 'one astral character is two units' },
    { value: 'a'.repeat(100), note: 'upper bound, 100 units' },
    {
      value: ` ${'a'.repeat(100)} `,
      note: 'trim happens before the length check',
    },
    { value: 'A﻿B', note: 'an interior BOM is Cf, not Cc' },
  ],
  reject: [
    { value: '', note: 'empty' },
    { value: '   ', note: 'blank after trim' },
    { value: 'A', note: 'one unit, below the bound' },
    { value: ' A ', note: 'one unit after trim' },
    { value: 'a'.repeat(101), note: 'one unit over the bound' },
    { value: `${'😀'.repeat(50)}a`, note: '101 units from 50 emoji and one a' },
    { value: 'Al\nB', note: 'newline is a control character' },
    { value: 'A\tB', note: 'tab is a control character' },
    { value: 'Al\u0000', note: 'NUL is a control character' },
    { value: 'Al\u007f', note: 'DEL is a control character' },
    { value: 'Al\u0085', note: 'NEL is Cc and trim() does not remove it' },
  ],
};
