import type { CounterState } from './attempt-counter.js';
import {
  passwordResetCooldown,
  passwordResetOutcome,
  resetTokenExpiresAt,
  RESET_TOKEN_TTL_SECONDS,
} from './password-reset.js';

const START = new Date('2026-03-10T12:00:00.000Z');
const agoMs = (ms: number): Date => new Date(START.getTime() - ms);

describe('reset token lifetime (AC-3, BR-004)', () => {
  it('lives 1800 seconds (AC-3)', () => {
    expect(RESET_TOKEN_TTL_SECONDS).toBe(1800);
  });

  it('expires 1 800 000 ms after now (AC-3)', () => {
    expect(resetTokenExpiresAt(START)).toEqual(
      new Date(START.getTime() + 1_800_000),
    );
  });
});

describe('passwordResetCooldown (AC-5, BR-004, D-01-33)', () => {
  const counter = (overrides: Partial<CounterState> = {}): CounterState => ({
    failureCount: 1,
    lastFailureAt: START,
    waitUntil: START,
    expiresAt: new Date(START.getTime() + 3_600_000),
    ...overrides,
  });

  it('admits a freshly created counter, which has no accepted request yet (AC-5)', () => {
    expect(
      passwordResetCooldown(
        counter({ failureCount: 0, lastFailureAt: START }),
        START,
      ),
    ).toEqual({ admit: true });
  });

  it.each([
    { elapsed: 1, retry: 60 },
    { elapsed: 10_000, retry: 50 },
    { elapsed: 59_999, retry: 1 },
  ])(
    'refuses $elapsed ms after the last accepted request with $retry s (AC-5)',
    ({ elapsed, retry }) => {
      expect(
        passwordResetCooldown(
          counter({ lastFailureAt: agoMs(elapsed) }),
          START,
        ),
      ).toEqual({ admit: false, retryAfterSeconds: retry });
    },
  );

  it('admits exactly 60 000 ms after the last accepted request (AC-5)', () => {
    expect(
      passwordResetCooldown(counter({ lastFailureAt: agoMs(60_000) }), START),
    ).toEqual({ admit: true });
  });

  it('admits an expired counter whose last request is an hour old (AC-5)', () => {
    expect(
      passwordResetCooldown(
        counter({
          failureCount: 3,
          lastFailureAt: agoMs(3_600_000),
          expiresAt: START,
        }),
        START,
      ),
    ).toEqual({ admit: true });
  });
});

describe('passwordResetOutcome (US-01-10-api AC-4, BR-004)', () => {
  const EXPIRES = new Date(START.getTime() + 1_800_000);
  const PAST = new Date(START.getTime() - 1);
  const row = (overrides: {
    expiresAt?: Date;
    consumedAt?: Date | null;
    invalidatedAt?: Date | null;
  }) => ({
    expiresAt: EXPIRES,
    consumedAt: null,
    invalidatedAt: null,
    ...overrides,
  });

  it('is invalid for an unknown token (AC-4)', () => {
    expect(passwordResetOutcome(null, START)).toBe('invalid');
  });

  it.each([
    ['1 ms before expiry', new Date(EXPIRES.getTime() - 1), 'valid'],
    ['exactly at expiry (exclusive boundary)', EXPIRES, 'expired'],
    ['1 ms after expiry', new Date(EXPIRES.getTime() + 1), 'expired'],
  ] as const)(
    'an unused token %s is evaluated as %s (AC-4)',
    (_note, now, expected) => {
      expect(passwordResetOutcome(row({}), now)).toBe(expected);
    },
  );

  it.each([
    ['consumed with a future expiry', { consumedAt: PAST }],
    ['consumed with a past expiry', { consumedAt: PAST, expiresAt: PAST }],
    ['superseded with a future expiry', { invalidatedAt: PAST }],
    [
      'superseded with a past expiry, not expired',
      { invalidatedAt: PAST, expiresAt: PAST },
    ],
    ['consumed and superseded', { consumedAt: PAST, invalidatedAt: PAST }],
  ])('is invalid for a token %s (AC-4)', (_note, overrides) => {
    expect(passwordResetOutcome(row(overrides), START)).toBe('invalid');
  });
});
