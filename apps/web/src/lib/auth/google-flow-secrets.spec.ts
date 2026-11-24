// @vitest-environment node
import { createHash } from 'node:crypto';
import { isSameState, newGoogleFlowSecrets } from './google-flow-secrets';

const BASE64URL_43 = /^[A-Za-z0-9_-]{43}$/;

describe('newGoogleFlowSecrets', () => {
  it.each(['state', 'nonce', 'codeVerifier', 'codeChallenge'] as const)(
    '%s is 32 random bytes as 43 base64url characters (AC-2)',
    (field) => {
      expect(newGoogleFlowSecrets()[field]).toMatch(BASE64URL_43);
    },
  );

  it('gives a nonce that meets the api rule ^[A-Za-z0-9\\-._~]{22,128}$ (AC-2)', () => {
    expect(newGoogleFlowSecrets().nonce).toMatch(/^[A-Za-z0-9\-._~]{22,128}$/);
  });

  it('gives a verifier that meets RFC 7636 (43 to 128 unreserved characters) (AC-2)', () => {
    expect(newGoogleFlowSecrets().codeVerifier).toMatch(/^[A-Za-z0-9\-._~]{43,128}$/);
  });

  it('derives codeChallenge as base64url(SHA-256(codeVerifier)) (AC-2)', () => {
    const { codeVerifier, codeChallenge } = newGoogleFlowSecrets();

    expect(codeChallenge).toBe(createHash('sha256').update(codeVerifier).digest('base64url'));
  });

  it('gives distinct values between calls and between the fields of one call (AC-2)', () => {
    const first = newGoogleFlowSecrets();
    const second = newGoogleFlowSecrets();

    for (const field of ['state', 'nonce', 'codeVerifier', 'codeChallenge'] as const) {
      expect(first[field]).not.toBe(second[field]);
    }
    expect(new Set([first.state, first.nonce, first.codeVerifier]).size).toBe(3);
  });
});

describe('isSameState', () => {
  const state = 'a'.repeat(43);

  it.each([
    ['equal values', state, state, true],
    ['one character differs', state, `${'a'.repeat(42)}b`, false],
    ['the first character differs', state, `b${'a'.repeat(42)}`, false],
    ['the second is shorter', state, 'a'.repeat(42), false],
    ['the second is longer', state, 'a'.repeat(44), false],
    ['one side is empty', state, '', false],
    ['both are empty', '', '', true],
  ])('%s (AC-2, AC-4)', (_name, a, b, expected) => {
    expect(isSameState(a, b)).toBe(expected);
  });

  it('does not throw when the lengths differ (AC-4)', () => {
    expect(() => isSameState('abc', 'abcdef')).not.toThrow();
  });
});
