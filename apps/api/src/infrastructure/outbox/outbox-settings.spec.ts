import { DEFAULT_OUTBOX_SETTINGS, retryDelayMs } from './outbox-settings.js';

describe('outbox settings', () => {
  it.each([
    [1, 60_000],
    [2, 300_000],
    [3, 900_000],
    [4, 3_600_000],
  ])('waits %i-th failed attempt delay %i ms (AC-3)', (attempt, delay) => {
    expect(retryDelayMs(DEFAULT_OUTBOX_SETTINGS, attempt)).toBe(delay);
  });

  it('has one delay per retry (AC-3)', () => {
    const { maxAttempts, retryDelaysMs } = DEFAULT_OUTBOX_SETTINGS;
    expect(maxAttempts).toBeGreaterThan(0);
    expect(retryDelaysMs).toHaveLength(maxAttempts - 1);
  });

  it('keeps a claim longer than the SMTP timeouts, 10 + 10 + 30 s (AC-3)', () => {
    expect(DEFAULT_OUTBOX_SETTINGS.claimExpiryMs).toBeGreaterThan(50_000);
  });
});
