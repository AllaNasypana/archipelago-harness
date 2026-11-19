// BR-002, D-01-11 (2): 8 to 128 UTF-16 units, never trimmed or normalized, with `\p{Lu}`, `\p{Ll}`,
// `[0-9]` and one character that is neither `\p{L}` nor `\p{N}` (all with the `u` flag).
// Values are the raw input (ADR-004, US-01-03-api spec).
import type { VectorSet } from './sign-in.js';

export const passwordVectors: VectorSet = {
  accept: [
    { value: 'Abcdef1!', note: 'eight units, the lower bound' },
    { value: 'Abcdef1 ', note: 'a space counts as the special character' },
    { value: ' Abcdef1! ', note: 'surrounding spaces are kept, not trimmed' },
    { value: 'Абвгде1!', note: 'Cyrillic upper and lower case' },
    { value: 'Abc1😀xy', note: 'eight units; the emoji is the special one' },
    {
      value: 'Abcdef1\ud800',
      note: 'a lone surrogate is neither a letter nor a number',
    },
    { value: `Abcdef1!${'a'.repeat(120)}`, note: 'upper bound, 128 units' },
  ],
  reject: [
    { value: 'Abcde1!', note: 'seven units' },
    { value: 'Ab1😀xy', note: 'seven units with an astral character' },
    { value: `Abcdef1!${'a'.repeat(121)}`, note: '129 units' },
    { value: 'abcdef1!', note: 'no upper case letter' },
    { value: 'ABCDEF1!', note: 'no lower case letter' },
    { value: 'Abcdefg!', note: 'no digit' },
    { value: 'Abcdef١!', note: 'an Arabic-Indic digit is not [0-9]' },
    { value: 'Abcdef12', note: 'no special character' },
    { value: 'Abcdef1²', note: '² is \\p{N}, not a special character' },
  ],
};

/** The password the confirmation candidates are compared with (NFC `é`). */
export const passwordConfirmationPassword = 'Abcdéf1!';

// BR-002, A4: the confirmation must equal the password exactly (`===`), no normalization.
export const passwordConfirmationVectors: VectorSet = {
  accept: [
    {
      value: 'Abcdéf1!',
      note: 'the same string as passwordConfirmationPassword',
    },
  ],
  reject: [
    { value: 'Abcdéf1!', note: 'NFD form of the same text' },
    { value: 'Abcdéf1! ', note: 'trailing space' },
    { value: 'abcdéf1!', note: 'different case' },
    { value: 'Abcdéf1!​', note: 'trailing zero-width space' },
    { value: '', note: 'empty' },
  ],
};
