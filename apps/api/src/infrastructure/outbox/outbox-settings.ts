export interface OutboxSettings {
  maxAttempts: number;
  /** Delay after failed attempt 1..maxAttempts-1. */
  retryDelaysMs: number[];
  /** Must exceed the SMTP timeouts (10 + 10 + 30 s) plus the handler's own work. */
  claimExpiryMs: number;
  batchSize: number;
  pollIntervalMs: number;
}

export const OUTBOX_SETTINGS = Symbol('OUTBOX_SETTINGS');

export const DEFAULT_OUTBOX_SETTINGS: OutboxSettings = {
  maxAttempts: 5,
  retryDelaysMs: [60_000, 300_000, 900_000, 3_600_000],
  claimExpiryMs: 120_000,
  batchSize: 10,
  pollIntervalMs: 5_000,
};

export function retryDelayMs(
  settings: OutboxSettings,
  failedAttempt: number,
): number {
  const delays = settings.retryDelaysMs;
  return delays[failedAttempt - 1] ?? delays[delays.length - 1] ?? 0;
}
