// BR-012, CON-AC-04: a Contribution duration is a whole number of minutes, 1 to 1440 inclusive;
// fractions and numbers outside the range are rejected. Only numbers are in the set: a JSON string,
// `null` and an absent value are transport cases tested beside the DTO. Mirrored by class-validator
// (api) and Zod (web) (ADR-004, US-04-04-api spec).
import type { NormalizedVectorSet } from './stored-name.js';

export interface NumberVector {
  value: number;
  note: string;
}

export interface NumberVectorSet {
  accept: NumberVector[];
  reject: NumberVector[];
}

const a = (n: number): string => 'a'.repeat(n);

const durationMinutes: NumberVectorSet = {
  accept: [
    { value: 1, note: 'lower bound, one minute' },
    { value: 59, note: 'just under an hour' },
    { value: 60, note: 'one hour' },
    { value: 1439, note: 'one under the upper bound' },
    { value: 1440, note: 'upper bound, a full day' },
  ],
  reject: [
    { value: 0, note: 'zero is below the lower bound' },
    { value: 1441, note: 'one over the upper bound' },
    { value: -1, note: 'negative' },
    { value: 1.5, note: 'a fraction is not whole minutes' },
  ],
};

// D-04-22, CON-AC-05: a Contribution note is trimmed at the ends only (inner text, tabs and line
// breaks kept, no NFC); empty after trim is stored as null; at most 500 UTF-16 units after trim; a
// `\p{Cc}` other than tab, LF and CR is rejected. Values are the raw input; accept entries carry the
// expected stored form. `null` and an absent value are tested beside the DTO. Mirrored by
// class-validator (api) and Zod (web) (ADR-004).
const note: NormalizedVectorSet = {
  accept: [
    { value: '', note: 'empty is stored as null', stored: null },
    { value: '   ', note: 'blank is stored as null', stored: null },
    { value: ' \n ', note: 'whitespace and a line break is null', stored: null },
    { value: ' Note ', note: 'ends trimmed', stored: 'Note' },
    { value: '  a  b  ', note: 'inner spaces kept', stored: 'a  b' },
    { value: 'Line one\nLine two', note: 'line break kept', stored: 'Line one\nLine two' },
    { value: 'a\tb', note: 'inner tab kept', stored: 'a\tb' },
    { value: 'a\r\nb', note: 'CRLF kept', stored: 'a\r\nb' },
    { value: 'Café', note: 'no NFC for a note', stored: 'Café' },
    { value: 'Біг уранці', note: 'Cyrillic kept', stored: 'Біг уранці' },
    { value: a(500), note: 'upper bound, 500 units', stored: a(500) },
    { value: ` ${a(500)}\n`, note: 'trim happens before the length check', stored: a(500) },
    { value: '😀'.repeat(250), note: '250 emoji are 500 units', stored: '😀'.repeat(250) },
  ],
  reject: [
    { value: a(501), note: 'one unit over the bound' },
    { value: `${'😀'.repeat(250)}a`, note: '501 units from 250 emoji and one a' },
    { value: 'a\u0000b', note: 'NUL is a control character' },
    { value: 'a\u007f', note: 'DEL is a control character' },
    { value: 'a\u0085b', note: 'NEL is Cc' },
    { value: '\u0085', note: 'NEL survives trim(), so it is not null' },
    { value: ' \u0085 ', note: 'NEL survives trim(), so it is not null' },
  ],
};

export const contributionVectors = { durationMinutes, note };
