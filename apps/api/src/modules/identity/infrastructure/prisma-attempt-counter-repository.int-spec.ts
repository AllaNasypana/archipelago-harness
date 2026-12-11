import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  compileIdentityTestModule,
  type IdentityTestApp,
} from '../../../../test/support/identity-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  counterRow,
  counterRowCount,
  insertCounter,
  insertExpiredCounters,
  throttleKeyHash,
} from '../../../../test/support/throttle-fixtures.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import type { CounterState } from '../domain/attempt-counter.js';
import type { CounterKey } from '../application/attempt-counter-repository.js';

const NOW = new Date('2026-01-01T00:00:00.000Z');
const at = (ms: number): Date => new Date(NOW.getTime() + ms);
const fresh: CounterState = {
  failureCount: 0,
  lastFailureAt: NOW,
  waitUntil: NOW,
  expiresAt: at(900_000),
};
const keyFor = (
  value: string,
  scope: 'account' | 'client' = 'account',
  policy = 'sign_in',
): CounterKey => ({ policy, scope, keyHash: throttleKeyHash(value) });
const unique = (): string => `value-${randomUUID()}`;

/** Runs `work` in a transaction that stays open until `release()` is called. */
function holdTransaction(
  app: IdentityTestApp,
  work: Parameters<IdentityTestApp['unitOfWork']['run']>[0],
) {
  let release!: () => void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  let entered!: () => void;
  const entry = new Promise<void>((resolve) => {
    entered = resolve;
  });
  const done = app.unitOfWork.run(async (tx) => {
    await work(tx);
    entered();
    await released;
  });
  // Rejects at once when `work` fails, instead of waiting for an entry that never comes.
  const inside = Promise.race([entry, done]);
  return { inside, release, done };
}

describe('PrismaAttemptCounterRepository (AC-6, A5, C4)', () => {
  let app: IdentityTestApp;

  beforeEach(async () => {
    app = await compileIdentityTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.close();
  });

  afterAll(closeIdentityDb);

  describe('lockOrCreate', () => {
    it('inserts the fresh row and returns it with count 0', async () => {
      const value = unique();

      const row = await app.unitOfWork.run((tx) =>
        app.counters.lockOrCreate(keyFor(value), fresh, tx),
      );

      expect(row).toEqual({ id: expect.any(String), ...fresh });
      const stored = await counterRow('account', value);
      expect(stored).toMatchObject({
        id: row.id,
        failure_count: 0,
        last_failure_at: NOW,
        wait_until: NOW,
        expires_at: at(900_000),
      });
    });

    it('returns an existing row unchanged and ignores the fresh values', async () => {
      const value = unique();
      await insertCounter({
        scope: 'account',
        value,
        failureCount: 4,
        lastFailureAt: at(-10_000),
        waitUntil: at(-10_000),
        expiresAt: at(890_000),
      });

      const row = await app.unitOfWork.run((tx) =>
        app.counters.lockOrCreate(keyFor(value), fresh, tx),
      );

      expect(row).toEqual({
        id: expect.any(String),
        failureCount: 4,
        lastFailureAt: at(-10_000),
        waitUntil: at(-10_000),
        expiresAt: at(890_000),
      });
    });

    it('leaves no row behind when the transaction rolls back', async () => {
      const value = unique();

      await expect(
        app.unitOfWork.run(async (tx) => {
          await app.counters.lockOrCreate(keyFor(value), fresh, tx);
          throw new Error('roll back');
        }),
      ).rejects.toThrow('roll back');

      expect(await counterRow('account', value)).toBeUndefined();
    });

    it('keeps one row per policy, scope and key', async () => {
      const value = unique();
      const run = (key: CounterKey) =>
        app.unitOfWork.run((tx) => app.counters.lockOrCreate(key, fresh, tx));

      const first = await run(keyFor(value));
      const again = await run(keyFor(value));
      const otherScope = await run(keyFor(value, 'client'));
      const otherPolicy = await run(keyFor(value, 'account', 'resend'));

      expect(again.id).toBe(first.id);
      expect(otherScope.id).not.toBe(first.id);
      expect(otherPolicy.id).not.toBe(first.id);
    });

    it('makes a second caller wait for the first transaction and then see its write (A5)', async () => {
      const value = unique();
      const held = holdTransaction(app, async (tx) => {
        const row = await app.counters.lockOrCreate(keyFor(value), fresh, tx);
        await app.counters.save(row.id, { ...fresh, failureCount: 2 }, tx);
      });
      await held.inside;

      let secondDone = false;
      const second = app.unitOfWork
        .run((tx) => app.counters.lockOrCreate(keyFor(value), fresh, tx))
        .then((row) => {
          secondDone = true;
          return row;
        });
      await sleep(300);
      expect(secondDone).toBe(false);

      held.release();
      await held.done;
      expect((await second).failureCount).toBe(2);
    });
  });

  describe('lockById', () => {
    it('answers null for an id that does not exist', async () => {
      await expect(
        app.unitOfWork.run((tx) => app.counters.lockById(randomUUID(), tx)),
      ).resolves.toBeNull();
    });

    it('returns the row of an id', async () => {
      const value = unique();
      const created = await app.unitOfWork.run((tx) =>
        app.counters.lockOrCreate(keyFor(value), fresh, tx),
      );

      await expect(
        app.unitOfWork.run((tx) => app.counters.lockById(created.id, tx)),
      ).resolves.toEqual(created);
    });

    it('makes a second caller wait for the first transaction (F11)', async () => {
      const value = unique();
      const created = await app.unitOfWork.run((tx) =>
        app.counters.lockOrCreate(keyFor(value), fresh, tx),
      );
      const held = holdTransaction(app, (tx) =>
        app.counters.lockById(created.id, tx),
      );
      await held.inside;

      let secondDone = false;
      const second = app.unitOfWork
        .run((tx) => app.counters.lockById(created.id, tx))
        .then(() => {
          secondDone = true;
        });
      await sleep(300);
      expect(secondDone).toBe(false);

      held.release();
      await held.done;
      await second;
    });
  });

  describe('save', () => {
    it('writes the count and all three times', async () => {
      const value = unique();
      const created = await app.unitOfWork.run((tx) =>
        app.counters.lockOrCreate(keyFor(value), fresh, tx),
      );
      const next: CounterState = {
        failureCount: 6,
        lastFailureAt: at(5_123),
        waitUntil: at(35_123),
        expiresAt: at(905_123),
      };

      await app.unitOfWork.run((tx) => app.counters.save(created.id, next, tx));

      expect(await counterRow('account', value)).toMatchObject({
        id: created.id,
        failure_count: 6,
        last_failure_at: at(5_123),
        wait_until: at(35_123),
        expires_at: at(905_123),
      });
    });

    it('refuses a negative count (CHECK failure_count >= 0)', async () => {
      const value = unique();
      const created = await app.unitOfWork.run((tx) =>
        app.counters.lockOrCreate(keyFor(value), fresh, tx),
      );

      await expect(
        app.unitOfWork.run((tx) =>
          app.counters.save(created.id, { ...fresh, failureCount: -1 }, tx),
        ),
      ).rejects.toThrow();
    });
  });

  describe('deleteByKey', () => {
    it('removes only the row of that policy, scope and key', async () => {
      const value = unique();
      for (const scope of ['account', 'client'] as const) {
        await insertCounter({
          scope,
          value,
          failureCount: 1,
          lastFailureAt: NOW,
          waitUntil: NOW,
          expiresAt: at(900_000),
        });
      }
      await insertCounter({
        scope: 'account',
        value,
        policy: 'resend',
        failureCount: 1,
        lastFailureAt: NOW,
        waitUntil: NOW,
        expiresAt: at(900_000),
      });

      await app.unitOfWork.run((tx) =>
        app.counters.deleteByKey(keyFor(value), tx),
      );

      expect(await counterRow('account', value)).toBeUndefined();
      expect(await counterRow('client', value)).toBeDefined();
      expect(await counterRowCount()).toBe(2);
    });
  });

  describe('deleteExpired (C4)', () => {
    const insertAt = (value: string, expiresAt: Date, policy = 'sign_in') =>
      insertCounter({
        scope: 'account',
        value,
        policy,
        failureCount: 1,
        lastFailureAt: at(-1_000_000),
        waitUntil: at(-1_000_000),
        expiresAt,
      });

    it('deletes a row expiring exactly now and keeps one expiring a millisecond later', async () => {
      const [expired, live] = [unique(), unique()];
      await insertAt(expired, NOW);
      await insertAt(live, at(1));

      const deleted = await app.unitOfWork.run((tx) =>
        app.counters.deleteExpired('sign_in', NOW, 100, tx),
      );

      expect(deleted).toBe(1);
      expect(await counterRow('account', expired)).toBeUndefined();
      expect(await counterRow('account', live)).toBeDefined();
    });

    it('keeps the expired rows of another policy', async () => {
      const value = unique();
      await insertAt(value, at(-1_000), 'resend');

      const deleted = await app.unitOfWork.run((tx) =>
        app.counters.deleteExpired('sign_in', NOW, 100, tx),
      );

      expect(deleted).toBe(0);
      expect(await counterRowCount()).toBe(1);
    });

    it('deletes at most the limit, oldest expiry first', async () => {
      const [oldest, middle, newest] = [unique(), unique(), unique()];
      await insertAt(middle, at(-2_000));
      await insertAt(newest, at(-1_000));
      await insertAt(oldest, at(-3_000));

      const deleted = await app.unitOfWork.run((tx) =>
        app.counters.deleteExpired('sign_in', NOW, 2, tx),
      );

      expect(deleted).toBe(2);
      expect(await counterRow('account', oldest)).toBeUndefined();
      expect(await counterRow('account', middle)).toBeUndefined();
      expect(await counterRow('account', newest)).toBeDefined();
    });

    it('removes many expired rows in batches of the limit', async () => {
      await insertExpiredCounters(150, NOW);

      const deleted = await app.unitOfWork.run((tx) =>
        app.counters.deleteExpired('sign_in', NOW, 100, tx),
      );

      expect(deleted).toBe(100);
      expect(await counterRowCount()).toBe(50);
    });

    it('skips a row another transaction has locked instead of waiting for it', async () => {
      const [locked, free] = [unique(), unique()];
      await insertAt(locked, at(-1_000));
      await insertAt(free, at(-500));
      const lockedRow = (await counterRow('account', locked))!;
      const held = holdTransaction(app, (tx) =>
        app.counters.lockById(lockedRow.id, tx),
      );
      await held.inside;

      const outcome = await Promise.race([
        app.unitOfWork.run((tx) =>
          app.counters.deleteExpired('sign_in', NOW, 100, tx),
        ),
        sleep(3_000).then(() => 'waited' as const),
      ]);

      expect(outcome).toBe(1);
      held.release();
      await held.done;
      expect(await counterRow('account', locked)).toBeDefined();
      expect(await counterRow('account', free)).toBeUndefined();
    });

    const deleteExpired = (limit: number) =>
      app.unitOfWork.run((tx) =>
        app.counters.deleteExpired('sign_in', NOW, limit, tx),
      );

    it('returns the remainder on a second call after the limit was hit (AC-1)', async () => {
      const [oldest, middle, newest] = [unique(), unique(), unique()];
      await insertAt(middle, at(-2_000));
      await insertAt(newest, at(-1_000));
      await insertAt(oldest, at(-3_000));

      expect(await deleteExpired(2)).toBe(2);
      expect(await deleteExpired(2)).toBe(1);

      expect(await counterRow('account', newest)).toBeUndefined();
      expect(await counterRowCount()).toBe(0);
    });

    it('deletes the next batch of the limit on a second call (AC-1)', async () => {
      await insertExpiredCounters(150, NOW);

      expect(await deleteExpired(100)).toBe(100);
      expect(await deleteExpired(100)).toBe(50);

      expect(await counterRowCount()).toBe(0);
    });

    describe('with the nested-loop plan forced (AC-1a)', () => {
      const deleteWithNestedLoop = (limit: number) =>
        app.unitOfWork.run(async (tx) => {
          const client = prismaClientOf(tx);
          await client.$executeRaw`SET LOCAL enable_hashjoin = off`;
          await client.$executeRaw`SET LOCAL enable_mergejoin = off`;
          return app.counters.deleteExpired('sign_in', NOW, limit, tx);
        });

      it('deletes exactly the limit of 3 rows (AC-1a)', async () => {
        await insertAt(unique(), at(-3_000));
        await insertAt(unique(), at(-2_000));
        await insertAt(unique(), at(-1_000));

        expect(await deleteWithNestedLoop(2)).toBe(2);
        expect(await counterRowCount()).toBe(1);
      });

      it('deletes exactly the limit of 150 rows (AC-1a)', async () => {
        await insertExpiredCounters(150, NOW);

        expect(await deleteWithNestedLoop(100)).toBe(100);
        expect(await counterRowCount()).toBe(50);
      });
    });

    it('deletes all expired rows below the limit and keeps a live one (AC-2)', async () => {
      const live = unique();
      await insertAt(unique(), at(-3_000));
      await insertAt(unique(), at(-2_000));
      await insertAt(unique(), at(-1_000));
      await insertAt(live, at(1));

      expect(await deleteExpired(100)).toBe(3);

      expect(await counterRow('account', live)).toBeDefined();
      expect(await counterRowCount()).toBe(1);
    });

    it('lets a second cleanup take only the rows the first has not selected (AC-3)', async () => {
      await insertExpiredCounters(5, NOW);
      let firstDeleted = 0;
      const held = holdTransaction(app, async (tx) => {
        firstDeleted = await app.counters.deleteExpired('sign_in', NOW, 2, tx);
      });
      await held.inside;

      let secondDeleted: number | 'waited';
      try {
        secondDeleted = await Promise.race([
          deleteExpired(100),
          sleep(3_000).then(() => 'waited' as const),
        ]);
        expect(secondDeleted).toBe(3);
        // The first batch is deleted only in its open transaction: still visible outside it.
        expect(await counterRowCount()).toBe(2);
      } finally {
        held.release();
        await held.done;
      }
      expect(firstDeleted).toBe(2);
      expect(firstDeleted + (secondDeleted as number)).toBe(5);
      expect(await counterRowCount()).toBe(0);
    });
  });

  it('has the unique key and the check constraint of the spec (Persistence)', async () => {
    const constraints = await db().query<{ definition: string }>(
      `SELECT pg_get_constraintdef(c.oid) AS definition
         FROM pg_constraint c JOIN pg_class t ON t.oid = c.conrelid
         JOIN pg_namespace n ON n.oid = t.relnamespace
        WHERE n.nspname = 'app' AND t.relname = 'throttle_counters'`,
    );
    const indexes = await db().query<{ indexdef: string }>(
      `SELECT indexdef FROM pg_indexes
        WHERE schemaname = 'app' AND tablename = 'throttle_counters'`,
    );

    expect(constraints.rows.map((row) => row.definition)).toContain(
      'CHECK ((failure_count >= 0))',
    );
    const definitions = indexes.rows.map((row) => row.indexdef).join('\n');
    expect(definitions).toMatch(/UNIQUE INDEX .*\(policy, scope, key_hash\)/);
    expect(definitions).toMatch(/INDEX .*\(policy, expires_at\)/);
  });
});
