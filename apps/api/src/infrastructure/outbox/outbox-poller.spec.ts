import type { LoggerService } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import { gate } from '../../../test/support/test-email-handler.js';
import { OutboxPoller } from './outbox-poller.js';
import { OutboxProcessor } from './outbox-processor.js';
import { OUTBOX_SETTINGS } from './outbox-settings.js';

const POLL_MS = 1_000;
const SETTINGS = {
  maxAttempts: 3,
  retryDelaysMs: [1_000, 2_000],
  claimExpiryMs: 60_000,
  batchSize: 10,
  pollIntervalMs: POLL_MS,
};

type Call = {
  level: string;
  message: unknown;
  fields: Record<string, unknown>;
};
const calls: Call[] = [];
const record =
  (level: string) =>
  (message: unknown, ...rest: unknown[]) => {
    const fields = rest.find((arg) => typeof arg === 'object' && arg !== null);
    calls.push({
      level,
      message,
      fields: (fields ?? {}) as Record<string, unknown>,
    });
  };
const recorder: LoggerService = {
  log: record('log'),
  warn: record('warn'),
  error: record('error'),
  debug: record('debug'),
  verbose: record('verbose'),
  fatal: record('fatal'),
};

const crafted = Object.assign(
  new Error('to alice@example.com https://x.test/?t=tok123'),
  { code: 'P1001' },
);

describe('OutboxPoller', () => {
  let moduleRef: TestingModule | undefined;

  async function start(processDueEvents: () => Promise<void>) {
    moduleRef = await Test.createTestingModule({
      providers: [
        OutboxPoller,
        { provide: OutboxProcessor, useValue: { processDueEvents } },
        { provide: OUTBOX_SETTINGS, useValue: SETTINGS },
      ],
    })
      .setLogger(recorder)
      .compile();
    vi.useFakeTimers();
    await moduleRef.init();
  }

  beforeEach(() => {
    calls.length = 0;
  });

  afterEach(async () => {
    vi.useRealTimers();
    await moduleRef?.close().catch(() => undefined);
    moduleRef = undefined;
  });

  it('logs one sanitized warn for a failing tick and runs the next tick (AC-7)', async () => {
    const processDueEvents = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(crafted)
      .mockResolvedValue(undefined);
    await start(processDueEvents);

    await vi.advanceTimersByTimeAsync(POLL_MS);

    expect(processDueEvents).toHaveBeenCalledTimes(1);
    const warns = calls.filter((call) => call.level === 'warn');
    expect(warns).toHaveLength(1);
    expect(warns[0]?.message).toBe('outbox processing failed');
    expect(warns[0]?.fields).toMatchObject({
      errorClass: 'Error',
      errorCode: 'P1001',
    });
    const everything = JSON.stringify(calls);
    for (const raw of ['alice@example.com', 'https://x.test', 'tok123']) {
      expect(everything).not.toContain(raw);
    }

    await vi.advanceTimersByTimeAsync(POLL_MS);

    expect(processDueEvents).toHaveBeenCalledTimes(2);
  });

  it('does not start a tick while the previous one is pending (AC-7)', async () => {
    const pending = gate();
    const processDueEvents = vi.fn<() => Promise<void>>(() => pending.promise);
    await start(processDueEvents);

    await vi.advanceTimersByTimeAsync(POLL_MS * 5);
    expect(processDueEvents).toHaveBeenCalledTimes(1);

    pending.open();
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(POLL_MS);
    expect(processDueEvents).toHaveBeenCalledTimes(2);
  });

  it('stops ticking on destroy and waits for the tick in flight (AC-7)', async () => {
    const pending = gate();
    const processDueEvents = vi.fn<() => Promise<void>>(() => pending.promise);
    await start(processDueEvents);
    await vi.advanceTimersByTimeAsync(POLL_MS);
    expect(processDueEvents).toHaveBeenCalledTimes(1);

    let closed = false;
    const closing = moduleRef!.close().then(() => {
      closed = true;
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(closed).toBe(false);

    pending.open();
    await closing;
    await vi.advanceTimersByTimeAsync(POLL_MS * 10);

    expect(closed).toBe(true);
    expect(processDueEvents).toHaveBeenCalledTimes(1);
  });
});
