import { isEmailAddress } from './email.js';
import { GoogleSignInFailedError } from './errors.js';
import {
  creatableEmail,
  verifiedSubject,
  type GoogleIdTokenClaims,
} from './google-claims.js';

const NONCE = 'n'.repeat(22);

const claims = (
  overrides: Partial<Record<keyof GoogleIdTokenClaims, unknown>> = {},
): GoogleIdTokenClaims => ({
  sub: 'sub-1',
  nonce: NONCE,
  email: 'ada@example.com',
  email_verified: true,
  name: 'Ada Lovelace',
  given_name: 'Ada',
  family_name: 'Lovelace',
  ...overrides,
});

/** What the function throws, so a stub's plain `Error` fails the `instanceof` check. */
function failure(attempt: () => unknown): unknown {
  try {
    attempt();
  } catch (error) {
    return error;
  }
  throw new Error('expected the call to throw');
}

function expectReason(attempt: () => unknown, reason: string): void {
  const error = failure(attempt);
  expect(error).toBeInstanceOf(GoogleSignInFailedError);
  expect(error).toMatchObject({ code: 'google_sign_in_failed', reason });
}

describe('verifiedSubject (AC-3, epic §7.13, OIDC Core §2)', () => {
  it('returns the sub when the nonce is equal (AC-3)', () => {
    expect(verifiedSubject(claims({ sub: 'abc' }), NONCE)).toBe('abc');
  });

  it('accepts a sub of exactly 255 units (AC-3)', () => {
    const sub = 's'.repeat(255);

    expect(verifiedSubject(claims({ sub }), NONCE)).toBe(sub);
  });

  it.each([
    ['missing', undefined],
    ['null', null],
    ['a number', 12345],
    ['an object', {}],
    ['empty', ''],
    ['256 units', 's'.repeat(256)],
  ])('rejects a sub that is %s as id_token_invalid (AC-3)', (_name, sub) => {
    expectReason(
      () => verifiedSubject(claims({ sub }), NONCE),
      'id_token_invalid',
    );
  });

  it.each([
    ['different', 'm'.repeat(22)],
    ['differing only in case', NONCE.toUpperCase()],
    ['padded', ` ${NONCE}`],
    ['missing', undefined],
    ['not a string', 123],
  ])('rejects a nonce that is %s as nonce_mismatch (AC-3)', (_name, nonce) => {
    expectReason(
      () => verifiedSubject(claims({ nonce }), NONCE),
      'nonce_mismatch',
    );
  });
});

describe('creatableEmail (AC-3, AC-2, GOOG-AC-12, D-01-11 §3)', () => {
  it('returns the trimmed email of a verified account (AC-2)', () => {
    expect(creatableEmail(claims({ email: '  Ada@Example.COM ' }))).toBe(
      'Ada@Example.COM',
    );
  });

  it.each([
    ['false', false],
    ['the string "true"', 'true'],
    ['missing', undefined],
    ['1', 1],
    ['null', null],
  ])(
    'rejects email_verified that is %s as email_unverified (AC-3)',
    (_name, value) => {
      expectReason(
        () => creatableEmail(claims({ email_verified: value })),
        'email_unverified',
      );
    },
  );

  it.each([
    ['missing', undefined],
    ['not a string', 42],
    ['empty', ''],
    ['non-ASCII', 'ada@exämple.com'],
    ['without an at sign', 'ada.example.com'],
    ['with two at signs', 'a@b@example.com'],
    ['blank', '   '],
  ])('rejects an email that is %s as email_unusable (AC-3)', (_name, email) => {
    expectReason(() => creatableEmail(claims({ email })), 'email_unusable');
  });

  it('accepts an email of exactly 254 units and rejects 255 (AC-3)', () => {
    // 64 + "@" + 63 + "." + 63 + "." + 61 = 254; each label stays within 63 characters.
    const domain = [63, 63, 61].map((n) => 'b'.repeat(n)).join('.');
    const email254 = `${'a'.repeat(64)}@${domain}`;
    const email255 = `${email254}b`;
    expect(email254).toHaveLength(254);
    expect(isEmailAddress(email254)).toBe(true);
    expect(isEmailAddress(email255)).toBe(true);

    expect(creatableEmail(claims({ email: email254 }))).toBe(email254);
    expectReason(
      () => creatableEmail(claims({ email: email255 })),
      'email_unusable',
    );
  });

  it('checks email_verified before the email (AC-3)', () => {
    expectReason(
      () => creatableEmail(claims({ email_verified: false, email: undefined })),
      'email_unverified',
    );
  });
});
