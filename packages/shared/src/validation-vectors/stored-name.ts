// BR-007 D29, ADR-015, D-02-08: the stored-name rule (NFC, each `\s` run -> one space, trimmed;
// 2-100 UTF-16 units checked on that form; no `\p{Cc}` left). Named for the rule: Goal names reuse it.
// Values are the raw input; accept entries carry the expected stored form (D-02-09). Mirrored by
// class-validator (api) and Zod (web) (ADR-004, US-02-01-api spec).
import type { Vector } from './sign-in.js';

export interface NormalizedVector extends Vector {
  /** The value after normalization; `null` when the rule stores an empty text as null. */
  stored: string | null;
}

export interface NormalizedVectorSet {
  accept: NormalizedVector[];
  reject: Vector[];
}

const a = (n: number): string => 'a'.repeat(n);

export const storedNameVectors: NormalizedVectorSet = {
  accept: [
    { value: 'Al', note: 'two units, the lower bound', stored: 'Al' },
    { value: '😀', note: 'one astral character is two units', stored: '😀' },
    { value: '  Health  ', note: 'surrounding spaces trimmed', stored: 'Health' },
    { value: 'Health  Plan', note: 'repeated inner spaces collapse', stored: 'Health Plan' },
    { value: 'Health\tPlan', note: 'inner tab becomes a space', stored: 'Health Plan' },
    { value: 'Health\nPlan', note: 'inner line break becomes a space', stored: 'Health Plan' },
    { value: 'Health Plan', note: 'inner NBSP becomes a space', stored: 'Health Plan' },
    { value: '﻿Al', note: 'a leading BOM is whitespace', stored: 'Al' },
    { value: 'Café', note: 'decomposed form is stored as NFC', stored: 'Café' },
    { value: 'Йога', note: 'decomposed Cyrillic is stored as NFC', stored: 'Йога' },
    { value: 'Здоров’я', note: 'apostrophe and case are kept', stored: 'Здоров’я' },
    { value: a(100), note: 'upper bound, 100 units', stored: a(100) },
    { value: ` ${a(100)} `, note: 'trim happens before the length check', stored: a(100) },
    {
      value: `${a(50)}  ${a(49)}`,
      note: 'collapse brings 101 raw units to 100',
      stored: `${a(50)} ${a(49)}`,
    },
    { value: `é${a(99)}`, note: 'NFC brings 101 raw units to 100', stored: `é${a(99)}` },
  ],
  reject: [
    { value: '', note: 'empty' },
    { value: '   ', note: 'blank after trim' },
    { value: '\t\n', note: 'only whitespace characters' },
    { value: 'A', note: 'one unit, below the bound' },
    { value: ' A\t', note: 'one unit after trim' },
    { value: 'é', note: 'one unit after NFC' },
    { value: a(101), note: 'one unit over the bound' },
    { value: `${'😀'.repeat(50)}a`, note: '101 units from 50 emoji and one a' },
    { value: 'Al\u0000', note: 'NUL is a control character' },
    { value: 'Al\u007f', note: 'DEL is a control character' },
    { value: 'Al\u0085', note: 'NEL is Cc and is not `\\s`' },
  ],
};
