// REG-AC-03, D-01-11 (3): the WHATWG HTML5 `type=email` syntax (ASCII only, no dot required),
// at most 254 UTF-16 units after `String.prototype.trim` (the trim comes before the length check).
// Values are the raw input before any trim (ADR-004, US-01-03-api spec).
import type { VectorSet } from './sign-in.js';

const DOMAIN = `${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(50)}`;

/** A syntactically valid address of exactly `units` UTF-16 units. */
const addressOfLength = (units: number): string =>
  `${'a'.repeat(units - 1 - DOMAIN.length)}@${DOMAIN}`;

export const emailVectors: VectorSet = {
  accept: [
    { value: 'user@example.com', note: 'plain address' },
    { value: '  User@Example.COM  ', note: 'surrounding spaces are trimmed' },
    { value: 'a@b', note: 'no dot is required' },
    {
      value: "o'brien+tag@sub.example.co.uk",
      note: 'apostrophe, plus tag and subdomains',
    },
    { value: `a@${'b'.repeat(63)}.com`, note: 'a 63-character label' },
    { value: addressOfLength(254), note: 'upper bound, 254 units' },
    {
      value: ` ${addressOfLength(254)} `,
      note: 'trim happens before the length check',
    },
  ],
  reject: [
    { value: '', note: 'empty' },
    { value: '   ', note: 'blank after trim' },
    { value: 'plainaddress', note: 'no at sign' },
    { value: 'a@', note: 'empty domain' },
    { value: '@b', note: 'empty local part' },
    { value: 'a@b@c', note: 'two at signs' },
    { value: 'a b@c.d', note: 'inner space' },
    { value: 'a@b..c', note: 'empty label' },
    { value: 'a@-b.com', note: 'label starts with a hyphen' },
    { value: 'a@b-.com', note: 'label ends with a hyphen' },
    { value: `a@${'b'.repeat(64)}.com`, note: 'a 64-character label' },
    { value: '"q"@x.com', note: 'quoted local part' },
    { value: "ім'я@приклад.укр", note: 'non-ASCII address' },
    { value: 'user@exämple.com', note: 'non-ASCII domain' },
    {
      value: addressOfLength(255),
      note: '255 units that otherwise match the regex',
    },
  ],
};
