import {
  resendCooldown,
  RESEND_COOLDOWN_SECONDS,
} from './verification-resend.js';

const NOW = new Date('2026-01-01T00:10:00.000Z');
const agoMs = (ms: number): Date => new Date(NOW.getTime() - ms);

describe('resendCooldown (AC-1, AC-2, BR-004, A3)', () => {
  it('is fixed at 60 seconds (BR-004)', () => {
    expect(RESEND_COOLDOWN_SECONDS).toBe(60);
  });

  it('admits when no request was ever accepted (AC-1, A2)', () => {
    expect(resendCooldown(null, NOW)).toEqual({ admit: true });
  });

  it.each([
    ['exactly 60 000 ms', 60_000],
    ['60 001 ms', 60_001],
    ['one day', 86_400_000],
  ])('admits %s after the last request (AC-1)', (_name, elapsed) => {
    expect(resendCooldown(agoMs(elapsed), NOW)).toEqual({ admit: true });
  });

  it.each([
    { elapsed: 59_999, retry: 1 },
    { elapsed: 59_001, retry: 1 },
    { elapsed: 59_000, retry: 1 },
    { elapsed: 58_999, retry: 2 },
    { elapsed: 30_500, retry: 30 },
    { elapsed: 1, retry: 60 },
    { elapsed: 0, retry: 60 },
  ])(
    'refuses $elapsed ms after the last request with $retry s, rounded up (AC-2, A3)',
    ({ elapsed, retry }) => {
      expect(resendCooldown(agoMs(elapsed), NOW)).toEqual({
        admit: false,
        retryAfterSeconds: retry,
      });
    },
  );

  it('never reports less than one second (AC-2, A3)', () => {
    const decision = resendCooldown(agoMs(59_999), NOW);

    expect(decision).toMatchObject({ admit: false });
    expect(
      (decision as { retryAfterSeconds: number }).retryAfterSeconds,
    ).toBeGreaterThanOrEqual(1);
  });
});
