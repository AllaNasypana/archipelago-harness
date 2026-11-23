import { googleFullName } from './google-full-name.js';
import type { GoogleIdTokenClaims } from './google-claims.js';

const claims = (
  overrides: Partial<Record<keyof GoogleIdTokenClaims, unknown>> = {},
): GoogleIdTokenClaims => ({
  sub: 'sub-1',
  nonce: 'nonce',
  email: 'ada@example.com',
  email_verified: true,
  name: undefined,
  given_name: undefined,
  family_name: undefined,
  ...overrides,
});

const EMAIL = 'ada.lovelace@example.com';

describe('googleFullName (GOOG-03, A10, BR-006, D-01-11 §4, D-01-17; AC-2)', () => {
  describe('candidate order', () => {
    it('uses `name` first, trimmed (AC-2)', () => {
      expect(
        googleFullName(
          claims({
            name: '  Ada Lovelace  ',
            given_name: 'X',
            family_name: 'Y',
          }),
          EMAIL,
        ),
      ).toBe('Ada Lovelace');
    });

    it('joins given_name and family_name with one space when `name` is absent (AC-2)', () => {
      expect(
        googleFullName(
          claims({ given_name: '  Ada ', family_name: ' Lovelace  ' }),
          EMAIL,
        ),
      ).toBe('Ada Lovelace');
    });

    it('accepts given_name alone (AC-2)', () => {
      expect(googleFullName(claims({ given_name: 'Ada' }), EMAIL)).toBe('Ada');
    });

    it('accepts family_name alone (AC-2)', () => {
      expect(googleFullName(claims({ family_name: 'Lovelace' }), EMAIL)).toBe(
        'Lovelace',
      );
    });

    it('falls through a whitespace-only `name` (AC-2)', () => {
      expect(
        googleFullName(
          claims({ name: '   ', given_name: 'Ada', family_name: 'Lovelace' }),
          EMAIL,
        ),
      ).toBe('Ada Lovelace');
    });

    it('treats a claim that is not a string as absent (AC-2)', () => {
      expect(
        googleFullName(
          claims({
            name: 42,
            given_name: { first: 'x' },
            family_name: 'Lovelace',
          }),
          EMAIL,
        ),
      ).toBe('Lovelace');
    });

    it('falls through a 1-unit `name` (AC-2)', () => {
      expect(
        googleFullName(
          claims({ name: 'A', given_name: 'Ada', family_name: 'Lovelace' }),
          EMAIL,
        ),
      ).toBe('Ada Lovelace');
    });

    it('uses the email local part, before the last `@`, when no name claim is usable (AC-2)', () => {
      expect(googleFullName(claims(), 'ada.lovelace@example.com')).toBe(
        'ada.lovelace',
      );
      expect(googleFullName(claims(), 'first@second@example.com')).toBe(
        'first@second',
      );
    });

    it('uses the whole email when the local part is shorter than 2 units (AC-2)', () => {
      expect(googleFullName(claims(), 'a@example.com')).toBe('a@example.com');
    });
  });

  describe('length and content of a candidate', () => {
    it('keeps exactly 2 units (AC-2)', () => {
      expect(googleFullName(claims({ name: 'Al' }), EMAIL)).toBe('Al');
    });

    it('keeps exactly 100 units (AC-2)', () => {
      const name = 'a'.repeat(100);

      expect(googleFullName(claims({ name }), EMAIL)).toBe(name);
    });

    it('cuts 101 units to 100 (AC-2)', () => {
      expect(googleFullName(claims({ name: 'a'.repeat(101) }), EMAIL)).toBe(
        'a'.repeat(100),
      );
    });

    it('cuts to 99 units when unit 100 would split a surrogate pair (AC-2)', () => {
      const name = `${'a'.repeat(99)}😀`;
      expect(name).toHaveLength(101);

      expect(googleFullName(claims({ name }), EMAIL)).toBe('a'.repeat(99));
    });

    it('keeps a surrogate pair that ends exactly at unit 100 (AC-2)', () => {
      const name = `${'a'.repeat(98)}😀`;
      expect(name).toHaveLength(100);

      expect(googleFullName(claims({ name }), EMAIL)).toBe(name);
    });

    it('removes the space left at the end of the cut (AC-2)', () => {
      expect(
        googleFullName(claims({ name: `${'a'.repeat(99)} bbb` }), EMAIL),
      ).toBe('a'.repeat(99));
    });

    it.each([
      ['a control character', 'Ada\u0007Lovelace'],
      ['a newline', 'Ada\nLovelace'],
      ['a NUL', 'Ada\u0000'],
    ])('skips a candidate with %s (AC-2)', (_name, name) => {
      expect(
        googleFullName(
          claims({ name, given_name: 'Ada', family_name: 'Lovelace' }),
          EMAIL,
        ),
      ).toBe('Ada Lovelace');
    });

    it('skips a name made of control characters only and ends on the email local part (AC-2)', () => {
      expect(googleFullName(claims({ name: '\u0001\u0002' }), EMAIL)).toBe(
        'ada.lovelace',
      );
    });

    it.each([
      ['Cyrillic', 'Олена Коваленко'],
      ['an emoji', 'Ada 🌿'],
    ])('keeps %s (AC-2)', (_name, name) => {
      expect(googleFullName(claims({ name }), EMAIL)).toBe(name);
    });
  });
});
