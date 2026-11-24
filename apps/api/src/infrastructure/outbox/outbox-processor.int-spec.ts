import { randomUUID } from 'node:crypto';
import type { UnitOfWork } from '../../common/unit-of-work.js';
import { FakeClock } from '../../../test/support/fake-clock.js';
import {
  captureLogs,
  type LogCapture,
} from '../../../test/support/log-capture.js';
import {
  cleanTestEvents,
  closeTestDb,
  compileOutboxTestModule,
  countTestEvents,
  enqueue,
  rowForUser,
  TEST_SETTINGS,
  type CompileOptions,
  type OutboxTestApp,
} from '../../../test/support/outbox-test-module.js';
import {
  gate,
  RecordingHandler,
} from '../../../test/support/test-email-handler.js';

const TYPE = 'test.recording';
const EXPIRED = 'OutboxClaimExpiredError:OUTBOX_CLAIM_EXPIRED';
const LEAKS = ['alice@example.com', 'https://', 'tok123', 'Hello'];

const failure = (code: string) =>
  Object.assign(
    new Error(
      'rcpt alice@example.com link https://x.test/v?token=tok123 body Hello',
    ),
    { code },
  );

describe('OutboxProcessor', () => {
  const clock = new FakeClock();
  let handler: RecordingHandler;
  let apps: OutboxTestApp[];
  let logs: LogCapture | undefined;

  async function open(
    options: Partial<CompileOptions> = {},
  ): Promise<OutboxTestApp> {
    const app = await compileOutboxTestModule({
      clock,
      handlers: [handler],
      ...options,
    });
    if (apps.length === 0) await cleanTestEvents();
    apps.push(app);
    return app;
  }

  async function enqueueOne(app: OutboxTestApp, type = TYPE): Promise<string> {
    const userId = randomUUID();
    await enqueue(app, { type, ids: { userId } });
    return userId;
  }

  const outbox = (message: string) =>
    (logs?.entries() ?? []).filter((entry) => entry.message === message);

  beforeEach(() => {
    clock.set(new Date('2026-01-01T00:00:00.000Z'));
    handler = new RecordingHandler(TYPE);
    apps = [];
    logs = undefined;
  });

  afterEach(async () => {
    logs?.restore();
    await Promise.all(apps.map((app) => app.close()));
  });

  afterAll(closeTestDb);

  describe('same transaction (AC-1)', () => {
    it('stores a committed event PENDING and hands it to its handler once (AC-1)', async () => {
      const app = await open();
      const userId = await enqueueOne(app);

      const stored = await rowForUser(userId);
      expect(stored).toMatchObject({
        status: 'PENDING',
        attempts: 0,
        type: TYPE,
        locale: 'en',
      });
      expect(stored.next_attempt_at).toEqual(clock.now());

      await app.processor.processDueEvents();

      expect(handler.calls).toEqual([
        {
          id: stored.id,
          type: TYPE,
          ids: { userId },
          locale: 'en',
          attempt: 1,
        },
      ]);
      expect(await rowForUser(userId)).toMatchObject({
        status: 'DELIVERED',
        locked_until: null,
      });
    });

    it('leaves no row and never calls the handler after a rollback (AC-1)', async () => {
      const app = await open();
      const userId = randomUUID();

      const attempt = app.unitOfWork.run(async (tx) => {
        await app.outbox.enqueue({ type: TYPE, ids: { userId } }, tx);
        throw new Error('rollback');
      });

      await expect(attempt).rejects.toThrow('rollback');
      expect(await countTestEvents()).toBe(0);
      await app.processor.processDueEvents();
      expect(handler.calls).toHaveLength(0);
    });
  });

  describe('retry and failure (AC-3)', () => {
    it('records the sanitized error, retries after each delay and ends FAILED (AC-3)', async () => {
      const app = await open();
      handler.onHandle(async () => {
        throw failure('EAUTH');
      });
      const userId = await enqueueOne(app);
      const start = clock.now().getTime();

      await app.processor.processDueEvents();
      let row = await rowForUser(userId);
      expect(row).toMatchObject({
        status: 'PENDING',
        attempts: 1,
        last_error: 'Error:EAUTH',
      });
      expect(row.next_attempt_at).toEqual(new Date(start + 1_000));

      clock.advance(999);
      await app.processor.processDueEvents();
      expect(handler.calls).toHaveLength(1);

      clock.advance(1);
      await app.processor.processDueEvents();
      row = await rowForUser(userId);
      expect(row).toMatchObject({
        status: 'PENDING',
        attempts: 2,
        last_error: 'Error:EAUTH',
      });
      expect(row.next_attempt_at).toEqual(new Date(start + 1_000 + 2_000));

      clock.advance(2_000);
      await app.processor.processDueEvents();
      expect(await rowForUser(userId)).toMatchObject({
        status: 'FAILED',
        attempts: 3,
      });

      clock.advance(3_600_000);
      await app.processor.processDueEvents();
      expect(handler.calls).toHaveLength(3);
    });

    it('treats an event type without a handler as a failed attempt (AC-3)', async () => {
      const app = await open();
      const userId = await enqueueOne(app, 'test.unhandled');
      const start = clock.now().getTime();

      await app.processor.processDueEvents();

      const row = await rowForUser(userId);
      expect(row).toMatchObject({
        status: 'PENDING',
        attempts: 1,
        last_error: 'OutboxNoHandlerError:OUTBOX_NO_HANDLER',
      });
      expect(row.next_attempt_at).toEqual(new Date(start + 1_000));

      clock.advance(1_000);
      await app.processor.processDueEvents();
      expect(await rowForUser(userId)).toMatchObject({
        status: 'PENDING',
        attempts: 2,
      });
    });
  });

  describe('claims (AC-4)', () => {
    it('does not hand a DELIVERED event to the handler again (AC-4)', async () => {
      const app = await open();
      await enqueueOne(app);
      await app.processor.processDueEvents();

      clock.advance(3_600_000);
      await app.processor.processDueEvents();

      expect(handler.calls).toHaveLength(1);
    });

    it('calls the handler exactly once per event when two processors run concurrently (AC-4)', async () => {
      const a = await open({ settings: { batchSize: 5 } });
      const b = await open({ settings: { batchSize: 5 } });
      handler.onHandle(() => new Promise((resolve) => setTimeout(resolve, 20)));
      const userIds = Array.from({ length: 20 }, () => randomUUID());
      await a.unitOfWork.run(async (tx) => {
        for (const userId of userIds) {
          await a.outbox.enqueue({ type: TYPE, ids: { userId } }, tx);
        }
      });

      for (
        let round = 0;
        round < 10 && (await countTestEvents('PENDING')) > 0;
        round++
      ) {
        await Promise.all([
          a.processor.processDueEvents(),
          b.processor.processDueEvents(),
        ]);
      }

      expect(await countTestEvents('DELIVERED')).toBe(20);
      expect(handler.calls).toHaveLength(20);
      expect(new Set(handler.calls.map((call) => call.ids.userId))).toEqual(
        new Set(userIds),
      );
    });

    /** Claims one event with a handler that blocks (first call) and then throws, so a late outcome would show. */
    async function claimAndBlock(app: OutboxTestApp) {
      const first = gate();
      const second = gate();
      handler.onHandle(async () => {
        const call = handler.calls.length;
        if (call === 1) {
          await first.promise;
          throw failure('ELATE');
        }
        if (call === 2) await second.promise;
      });
      const userId = await enqueueOne(app);
      const firstRun = app.processor.processDueEvents();
      await vi.waitFor(() => expect(handler.calls).toHaveLength(1));
      return { userId, first, second, firstRun };
    }

    it('does not claim an event whose claim has not expired (AC-4)', async () => {
      const a = await open();
      const b = await open();
      const { userId, first, firstRun } = await claimAndBlock(a);

      await b.processor.processDueEvents();

      expect(handler.calls).toHaveLength(1);
      expect(await rowForUser(userId)).toMatchObject({
        status: 'PROCESSING',
        attempts: 1,
      });
      first.open();
      await firstRun;
    });

    it('claims an expired event again with a new attempt and calls the handler (AC-4)', async () => {
      const a = await open();
      const b = await open();
      const { userId, first, second, firstRun } = await claimAndBlock(a);
      clock.advance(TEST_SETTINGS.claimExpiryMs + 1);

      const secondRun = b.processor.processDueEvents();
      await vi.waitFor(() => expect(handler.calls).toHaveLength(2));

      expect(handler.calls[1]?.attempt).toBe(2);
      expect(await rowForUser(userId)).toMatchObject({
        status: 'PROCESSING',
        attempts: 2,
        last_error: EXPIRED,
      });
      second.open();
      await secondRun;
      expect(await rowForUser(userId)).toMatchObject({
        status: 'DELIVERED',
        attempts: 2,
      });
      first.open();
      await firstRun;
    });

    it('marks an expired claim at the attempt limit FAILED without calling the handler (AC-4)', async () => {
      const settings = { maxAttempts: 1, retryDelaysMs: [] };
      const a = await open({ settings });
      const b = await open({ settings });
      const { userId, first, firstRun } = await claimAndBlock(a);
      clock.advance(TEST_SETTINGS.claimExpiryMs + 1);

      await b.processor.processDueEvents();

      expect(handler.calls).toHaveLength(1);
      expect(await rowForUser(userId)).toMatchObject({
        status: 'FAILED',
        attempts: 1,
        last_error: EXPIRED,
      });
      first.open();
      await firstRun;
    });

    it('discards the late outcome of a claim that was taken over (AC-4)', async () => {
      const a = await open();
      const b = await open();
      const { userId, first, second, firstRun } = await claimAndBlock(a);
      clock.advance(TEST_SETTINGS.claimExpiryMs + 1);
      second.open();
      await b.processor.processDueEvents();
      expect(await rowForUser(userId)).toMatchObject({
        status: 'DELIVERED',
        attempts: 2,
      });

      first.open();
      await firstRun;

      expect(await rowForUser(userId)).toMatchObject({
        status: 'DELIVERED',
        attempts: 2,
      });
      expect(handler.calls).toHaveLength(2);
    });
  });

  describe('logging (AC-7)', () => {
    it('logs one sanitized warn per retry and one error at FAILED (AC-7)', async () => {
      const app = await open({
        settings: { maxAttempts: 2, retryDelaysMs: [1_000] },
      });
      logs = captureLogs();
      handler.onHandle(async () => {
        throw failure('EENVELOPE');
      });
      const userId = await enqueueOne(app);
      const eventId = (await rowForUser(userId)).id;
      let seen = '';

      await app.processor.processDueEvents();

      expect(outbox('outbox event delivery failed')).toHaveLength(1);
      expect(outbox('outbox event delivery failed')[0]).toMatchObject({
        level: 'warn',
        eventId,
        eventType: TYPE,
        attempt: 1,
        errorClass: 'Error',
        errorCode: 'EENVELOPE',
      });
      seen += logs.raw();
      logs.clear();

      clock.advance(1_000);
      await app.processor.processDueEvents();

      expect(outbox('outbox event failed permanently')).toHaveLength(1);
      expect(outbox('outbox event failed permanently')[0]).toMatchObject({
        level: 'error',
        eventId,
        eventType: TYPE,
        attempt: 2,
        errorClass: 'Error',
        errorCode: 'EENVELOPE',
      });
      seen += logs.raw();
      const row = await rowForUser(userId);
      for (const leak of LEAKS) {
        expect(seen).not.toContain(leak);
        expect(row.last_error).not.toContain(leak);
      }
    });

    it('logs one warn when an expired claim is reclaimed (AC-7)', async () => {
      const a = await open();
      const b = await open();
      logs = captureLogs();
      const first = gate();
      handler.onHandle(async () => {
        if (handler.calls.length === 1) await first.promise;
      });
      const userId = await enqueueOne(a);
      const firstRun = a.processor.processDueEvents();
      await vi.waitFor(() => expect(handler.calls).toHaveLength(1));
      clock.advance(TEST_SETTINGS.claimExpiryMs + 1);

      await b.processor.processDueEvents();

      expect(outbox('outbox claim expired')).toHaveLength(1);
      expect(outbox('outbox claim expired')[0]).toMatchObject({
        level: 'warn',
        eventId: (await rowForUser(userId)).id,
        errorClass: 'OutboxClaimExpiredError',
        errorCode: 'OUTBOX_CLAIM_EXPIRED',
      });
      first.open();
      await firstRun;
    });

    it('logs one error when an expired claim is at the attempt limit (AC-7)', async () => {
      const settings = { maxAttempts: 1, retryDelaysMs: [] };
      const a = await open({ settings });
      const b = await open({ settings });
      logs = captureLogs();
      const first = gate();
      handler.onHandle(() => first.promise);
      const userId = await enqueueOne(a);
      const firstRun = a.processor.processDueEvents();
      await vi.waitFor(() => expect(handler.calls).toHaveLength(1));
      clock.advance(TEST_SETTINGS.claimExpiryMs + 1);

      await b.processor.processDueEvents();

      expect(outbox('outbox event failed permanently')).toHaveLength(1);
      expect(outbox('outbox event failed permanently')[0]).toMatchObject({
        level: 'error',
        eventId: (await rowForUser(userId)).id,
        errorCode: 'OUTBOX_CLAIM_EXPIRED',
      });
      first.open();
      await firstRun;
    });

    it('logs one warn when recording the outcome fails and recovers by claim expiry (AC-7)', async () => {
      let failWrites = false;
      const wrap = (real: UnitOfWork): UnitOfWork => ({
        run: (work) =>
          failWrites ? Promise.reject(failure('P1001')) : real.run(work),
      });
      const app = await open({ wrapUnitOfWork: wrap });
      logs = captureLogs();
      handler.onHandle(async () => {
        if (handler.calls.length === 1) failWrites = true;
      });
      const userId = await enqueueOne(app);
      const eventId = (await rowForUser(userId)).id;

      await app.processor.processDueEvents();

      expect(outbox('outbox processing failed')).toHaveLength(1);
      expect(outbox('outbox processing failed')[0]).toMatchObject({
        level: 'warn',
        eventId,
        errorClass: 'Error',
        errorCode: 'P1001',
      });
      const row = await rowForUser(userId);
      expect(row.status).toBe('PROCESSING');
      for (const leak of LEAKS) {
        expect(logs.raw()).not.toContain(leak);
        expect(row.last_error ?? '').not.toContain(leak);
      }

      failWrites = false;
      clock.advance(TEST_SETTINGS.claimExpiryMs + 1);
      await app.processor.processDueEvents();

      expect(handler.calls).toHaveLength(2);
      expect(await rowForUser(userId)).toMatchObject({
        status: 'DELIVERED',
        attempts: 2,
      });
    });
  });
});
