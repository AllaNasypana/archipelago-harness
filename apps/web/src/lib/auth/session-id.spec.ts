// @vitest-environment node
import { hashSessionId, isWellFormedSessionId, newSessionId } from './session-id';

describe('newSessionId', () => {
  it('is 43 base64url characters (256 bits) (AC-1a)', () => {
    expect(newSessionId()).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('gives 1000 distinct identifiers (AC-1a)', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => newSessionId()));

    expect(ids.size).toBe(1000);
  });
});

describe('hashSessionId', () => {
  it('is the lowercase hex SHA-256 of the identifier (AC-1a)', () => {
    expect(hashSessionId('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });
});

describe('isWellFormedSessionId', () => {
  it.each([
    ['43 base64url characters', 'A'.repeat(43), true],
    ['43 characters with - and _', `-_${'a'.repeat(41)}`, true],
    ['42 characters', 'A'.repeat(42), false],
    ['44 characters', 'A'.repeat(44), false],
    ['a plus sign', `+${'A'.repeat(42)}`, false],
    ['a slash', `/${'A'.repeat(42)}`, false],
    ['padding', `=${'A'.repeat(42)}`, false],
    ['an empty string', '', false],
    ['non-ASCII letters', `${'я'.repeat(43)}`, false],
    ['a trailing newline', `${'A'.repeat(43)}\n`, false],
  ])('%s → %s (AC-3a)', (_name, value, expected) => {
    expect(isWellFormedSessionId(value)).toBe(expected);
  });
});
