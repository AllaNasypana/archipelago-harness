import {
  verificationExpiresAt,
  verificationOutcome,
  type VerificationTokenState,
} from './email-verification.js';

const NOW = new Date('2026-03-10T12:00:00.000Z');
const DAY = 86_400_000;

const unused = (expiresAt: Date): VerificationTokenState => ({
  expiresAt,
  consumedAt: null,
  invalidatedAt: null,
});

describe('verificationExpiresAt', () => {
  it('is exactly 24 hours after now (AC-1)', () => {
    expect(verificationExpiresAt(NOW)).toEqual(new Date(NOW.getTime() + DAY));
  });
});

describe('verificationOutcome', () => {
  const expiresAt = new Date(NOW.getTime() + DAY);

  it('is invalid for no row (AC-5)', () => {
    expect(verificationOutcome(null, NOW)).toBe('invalid');
  });

  it.each([
    ['before expiry', NOW],
    ['past expiry', new Date(expiresAt.getTime() + 1)],
  ])('is invalid for a consumed token %s (AC-4, AC-5)', (_note, now) => {
    expect(
      verificationOutcome({ ...unused(expiresAt), consumedAt: NOW }, now),
    ).toBe('invalid');
  });

  it.each([
    ['before expiry', NOW],
    ['past expiry', new Date(expiresAt.getTime() + 1)],
  ])('is invalid for an invalidated token %s (AC-5)', (_note, now) => {
    expect(
      verificationOutcome({ ...unused(expiresAt), invalidatedAt: NOW }, now),
    ).toBe('invalid');
  });

  it('is valid for an unused token one millisecond before expiry (AC-4)', () => {
    expect(
      verificationOutcome(unused(expiresAt), new Date(expiresAt.getTime() - 1)),
    ).toBe('valid');
  });

  it('is valid for an unused token well before expiry (AC-4)', () => {
    expect(verificationOutcome(unused(expiresAt), NOW)).toBe('valid');
  });

  it('is expired at exactly the expiry instant: the boundary is exclusive (AC-5)', () => {
    expect(verificationOutcome(unused(expiresAt), expiresAt)).toBe('expired');
  });

  it('is expired one millisecond after expiry (AC-5)', () => {
    expect(
      verificationOutcome(unused(expiresAt), new Date(expiresAt.getTime() + 1)),
    ).toBe('expired');
  });
});
