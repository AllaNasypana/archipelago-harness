// PRJ-BR-010, D-02-07, D-02-12: a Description is trimmed at the ends only (inner text, tabs and
// line breaks kept, no NFC); empty after trim is stored as null; at most 1,000 UTF-16 units after
// trim; a `\p{Cc}` other than tab, LF and CR is rejected. Values are the raw input; accept entries
// carry the expected stored form (D-02-09). Mirrored by class-validator (api) and Zod (web) (ADR-004).
import type { NormalizedVectorSet } from './stored-name.js';

const a = (n: number): string => 'a'.repeat(n);

export const descriptionVectors: NormalizedVectorSet = {
  accept: [
    { value: '', note: 'empty is stored as null', stored: null },
    { value: '   ', note: 'blank is stored as null', stored: null },
    { value: ' \n ', note: 'whitespace and a line break is null', stored: null },
    { value: ' Notes ', note: 'ends trimmed', stored: 'Notes' },
    { value: '  a  b  ', note: 'inner spaces kept', stored: 'a  b' },
    { value: 'Line one\nLine two', note: 'line break kept', stored: 'Line one\nLine two' },
    { value: 'a\tb', note: 'inner tab kept', stored: 'a\tb' },
    { value: 'a\r\nb', note: 'CRLF kept', stored: 'a\r\nb' },
    { value: '\t a \r\n', note: 'tab, CR and LF at the ends trimmed', stored: 'a' },
    { value: 'Café', note: 'no NFC for a Description', stored: 'Café' },
    { value: a(1000), note: 'upper bound, 1000 units', stored: a(1000) },
    { value: ` ${a(1000)}\n`, note: 'trim happens before the length check', stored: a(1000) },
  ],
  reject: [
    { value: a(1001), note: 'one unit over the bound' },
    { value: `${'😀'.repeat(500)}a`, note: '1001 units from 500 emoji and one a' },
    { value: 'a\u0000b', note: 'NUL is a control character' },
    { value: 'a\u0001', note: 'SOH is a control character' },
    { value: 'a\u007f', note: 'DEL is a control character' },
    { value: 'a\u0085b', note: 'NEL is Cc' },
    { value: '\u0085', note: 'NEL survives trim(), so it is not null' },
    { value: ' \u0085 ', note: 'NEL survives trim(), so it is not null' },
  ],
};
