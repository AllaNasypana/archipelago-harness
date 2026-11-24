// FR-002, PWD-02: sign-in transport rules mirrored by class-validator (api) and Zod (web).
// Lengths count UTF-16 code units (`string.length`); the email is trimmed (`String.prototype.trim`)
// before the length check and the password never is (ADR-004, US-01-01-api spec).

export interface Vector {
  value: string;
  note: string;
}

export interface VectorSet {
  accept: Vector[];
  reject: Vector[];
}

export const signInEmailVectors: VectorSet = {
  accept: [
    { value: 'a', note: 'single character; no syntax rule at sign-in' },
    { value: '  User@Example.COM  ', note: 'surrounding spaces are trimmed' },
    { value: 'not-an-email', note: 'no email syntax rule at sign-in (D-01-11)' },
    { value: "ім'я@приклад.укр", note: 'Cyrillic address' },
    { value: 'a'.repeat(1024), note: 'upper bound, 1024 units' },
    {
      value: ` ${'a'.repeat(1024)} `,
      note: 'trim happens before the length check',
    },
    { value: ' a ', note: 'ASCII spaces around one character' },
    {
      value: '﻿User@Example.COM ',
      note: 'BOM is whitespace for trim()',
    },
  ],
  reject: [
    { value: '', note: 'empty' },
    { value: '   ', note: 'blank after trim' },
    { value: '\t \n', note: 'tab and newline are blank after trim' },
    { value: 'a'.repeat(1025), note: 'one unit over the bound' },
    {
      value: ` ${'a'.repeat(1025)} `,
      note: 'still over the bound after trim',
    },
    { value: '  ﻿', note: 'spaces and BOM only: blank after trim' },
  ],
};

export const signInPasswordVectors: VectorSet = {
  accept: [
    { value: 'x', note: 'no strength rule (PWD-02)' },
    { value: ' ', note: 'a single space is a password; never trimmed' },
    { value: '  Abcdef1!  ', note: 'surrounding spaces are kept' },
    { value: 'пароль', note: 'Cyrillic' },
    { value: '🔑🔑', note: 'astral characters, 4 UTF-16 units' },
    { value: 'a'.repeat(1024), note: 'upper bound, 1024 units' },
    { value: '🔑'.repeat(512), note: '1024 UTF-16 units from 512 key emoji' },
  ],
  reject: [
    { value: '', note: 'empty' },
    { value: 'a'.repeat(1025), note: 'one unit over the bound' },
    { value: '🔑'.repeat(513), note: '1026 UTF-16 units from 513 key emoji' },
  ],
};
