// BR-031 (C1, C2): a Reflection answer is stored exactly as sent, never trimmed or converted; at
// most 2,000 UTF-16 units as sent, so CR + LF counts as two; a \p{Cc} other than tab, LF and CR
// is rejected. Mirrored by class-validator (api) and Zod (web) (ADR-004).
import type { NormalizedVectorSet } from './stored-name.js';

const a = (n: number): string => 'a'.repeat(n);

const accept = (value: string, note: string) => ({ value, note, stored: value });

export const reflectionAnswerVectors: NormalizedVectorSet = {
  accept: [
    accept('', 'empty'),
    accept('   ', 'spaces only'),
    accept(' \n Shipped the release \n ', 'spaces and a line break at both ends kept'),
    accept('a\tb', 'inner tab'),
    accept('a\nb', 'LF'),
    accept('a\r\nb', 'CR + LF'),
    accept('Cafe\u{301}', 'a decomposed letter, no NFC'),
    accept('Добрий тиждень', 'Cyrillic'),
    accept(a(2000), 'upper bound, 2000 units'),
    accept('😀'.repeat(1000), '2000 units from 1000 emoji'),
    accept(a(1999) + '\n', '1999 units and LF'),
    accept(a(1998) + '\r\n', '1998 units and CR + LF'),
  ],
  reject: [
    { value: a(2001), note: 'one unit over the bound' },
    { value: ' '.repeat(2001), note: 'spaces count: 2001 of them' },
    { value: '😀'.repeat(1000) + 'a', note: '1000 emoji and one unit' },
    { value: a(2000) + '\n', note: '2000 units and LF' },
    { value: a(1999) + '\r\n', note: 'CR + LF counts as two' },
    { value: 'a\x00b', note: 'NUL is a control character' },
    { value: 'a\x7f', note: 'DEL is a control character' },
    { value: 'a\x85b', note: 'NEL is Cc' },
  ],
};
