import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import type pg from 'pg';
import { UnitOfWork } from '../../../common/unit-of-work.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import { createUserWithWorkspace } from '../../../../test/support/project-fixtures.js';
import {
  finalizeWeek,
  insertWeek,
  weekRowsOf,
} from '../../../../test/support/week-fixtures.js';
import { WeekFinalizedError, WeekLock } from '../contracts/index.js';
import { WeeksModule } from '../weeks.module.js';
import { PrismaWeekRepository } from './prisma-week-repository.js';

const W1 = '2026-03-09';
const W2 = '2026-03-16';
const W3 = '2026-03-23';
const open = (...weeks: string[]) =>
  weeks.map((week_start) => ({ week_start, finalized: false }));

describe('WeekLock.assertOpen on PostgreSQL (int, US-04-01-api AC-2 to AC-6)', () => {
  let moduleRef: TestingModule;
  let unitOfWork: UnitOfWork;
  let lock: WeekLock;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot(), WeeksModule],
    }).compile();
    await moduleRef.init();
    unitOfWork = moduleRef.get(UnitOfWork, { strict: false });
    lock = moduleRef.get(WeekLock);
  });

  afterEach(cleanIdentity);

  afterAll(async () => {
    await moduleRef?.close();
    await closeIdentityDb();
  });

  const assertOpen = (workspaceId: string, weeks: string[]) =>
    unitOfWork.run((tx) => lock.assertOpen(workspaceId, weeks, tx));

  /** Waits until a backend waits on a lock (`pg_locks.granted = false`) while `settled()` is false. */
  async function waitForBlockedBackend(settled: () => boolean): Promise<void> {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const result = await db().query(
        'SELECT 1 FROM pg_locks WHERE NOT granted LIMIT 1',
      );
      if (result.rowCount! > 0) return;
      if (settled()) throw new Error('assertOpen settled without waiting');
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    throw new Error('no backend waited on a lock');
  }

  describe('creation and locking (AC-2)', () => {
    it('creates the row on first use and is idempotent on the second call (AC-2)', async () => {
      const { workspaceId } = await createUserWithWorkspace();

      await assertOpen(workspaceId, [W2]);
      await assertOpen(workspaceId, [W2]);

      expect(await weekRowsOf(workspaceId)).toEqual(open(W2));
    });

    it('creates several weeks, duplicates collapsed, in any input order (AC-2)', async () => {
      const { workspaceId } = await createUserWithWorkspace();

      await assertOpen(workspaceId, [W3, W1, W3, W2]);

      expect(await weekRowsOf(workspaceId)).toEqual(open(W1, W2, W3));
    });

    it('resolves for an empty list and writes nothing (AC-2)', async () => {
      const { workspaceId } = await createUserWithWorkspace();

      await expect(assertOpen(workspaceId, [])).resolves.toBeUndefined();

      expect(await weekRowsOf(workspaceId)).toEqual([]);
    });

    it('lets two concurrent transactions use the same new week without a unique violation (AC-2)', async () => {
      const { workspaceId } = await createUserWithWorkspace();

      const results = await Promise.allSettled([
        assertOpen(workspaceId, [W1, W2]),
        assertOpen(workspaceId, [W2, W1]),
        assertOpen(workspaceId, [W2]),
      ]);

      expect(results.map((result) => result.status)).toEqual([
        'fulfilled',
        'fulfilled',
        'fulfilled',
      ]);
      expect(await weekRowsOf(workspaceId)).toEqual(open(W1, W2));
    });

    it('keeps the locks until the caller transaction ends (AC-2)', async () => {
      const { workspaceId } = await createUserWithWorkspace();
      // A row created inside the transaction is invisible to `other`; it must exist to be locked.
      await insertWeek(workspaceId, W1);
      await insertWeek(workspaceId, W2);
      const other = await db().connect();
      try {
        await other.query("SET lock_timeout = '300ms'");
        await unitOfWork.run(async (tx) => {
          await lock.assertOpen(workspaceId, [W1, W2], tx);
          for (const week of [W1, W2]) {
            await expect(
              other.query(
                'SELECT 1 FROM app.weeks WHERE workspace_id = $1 AND week_start = $2::date FOR UPDATE',
                [workspaceId, week],
              ),
            ).rejects.toMatchObject({ code: '55P03' });
          }
        });
      } finally {
        other.release();
      }
    });

    it('rejects a non-Monday raw insert with the CHECK constraint (AC-2)', async () => {
      const { workspaceId } = await createUserWithWorkspace();

      await expect(
        db().query(
          `INSERT INTO app.weeks (workspace_id, week_start) VALUES ($1, '2026-03-17')`,
          [workspaceId],
        ),
      ).rejects.toMatchObject({ code: '23514' });
    });
  });

  describe('finalized week (AC-3)', () => {
    it('throws WeekFinalizedError for a finalized week (AC-3)', async () => {
      const { workspaceId } = await createUserWithWorkspace();
      await insertWeek(workspaceId, W2, true);

      const error = await assertOpen(workspaceId, [W2]).then(
        () => null,
        (caught: unknown) => caught,
      );

      expect(error).toBeInstanceOf(WeekFinalizedError);
      expect(error).toMatchObject({ code: 'week_finalized', weekStart: W2 });
    });

    it('names the finalized week among open ones and never reaches the caller step (AC-3)', async () => {
      const { workspaceId } = await createUserWithWorkspace();
      await insertWeek(workspaceId, W2, true);
      let reached = false;

      const error = await unitOfWork
        .run(async (tx) => {
          await lock.assertOpen(workspaceId, [W3, W2, W1], tx);
          reached = true;
        })
        .then(
          () => null,
          (caught: unknown) => caught,
        );

      expect(error).toMatchObject({ code: 'week_finalized', weekStart: W2 });
      expect(reached).toBe(false);
    });
  });

  describe('mutation first (AC-4)', () => {
    it('makes a FOR UPDATE of the week wait until the mutation ends, then a later assertOpen throws (AC-4)', async () => {
      const { workspaceId } = await createUserWithWorkspace();
      await insertWeek(workspaceId, W2); // visible to the second connection
      const finalizer = await db().connect();
      try {
        await finalizer.query("SET lock_timeout = '300ms'");
        await unitOfWork.run(async (tx) => {
          await lock.assertOpen(workspaceId, [W2], tx);
          await expect(
            finalizer.query(
              'SELECT 1 FROM app.weeks WHERE workspace_id = $1 AND week_start = $2::date FOR UPDATE',
              [workspaceId, W2],
            ),
          ).rejects.toMatchObject({ code: '55P03' });
        });

        await finalizer.query('BEGIN');
        await finalizer.query(
          'SELECT 1 FROM app.weeks WHERE workspace_id = $1 AND week_start = $2::date FOR UPDATE',
          [workspaceId, W2],
        );
        await finalizer.query(
          'UPDATE app.weeks SET finalized_at = now() WHERE workspace_id = $1 AND week_start = $2::date',
          [workspaceId, W2],
        );
        await finalizer.query('COMMIT');
      } finally {
        finalizer.release();
      }

      await expect(assertOpen(workspaceId, [W2])).rejects.toBeInstanceOf(
        WeekFinalizedError,
      );
    });
  });

  describe('finalizer first (AC-5)', () => {
    it('waits for an uncommitted finalizer and then throws, never resolving on the old value (AC-5)', async () => {
      const { workspaceId } = await createUserWithWorkspace();
      await insertWeek(workspaceId, W2);
      const finalizer: pg.PoolClient = await db().connect();
      let settled = false;
      let outcome: PromiseSettledResult<void> | undefined;
      try {
        await finalizer.query('BEGIN');
        await finalizer.query(
          'SELECT 1 FROM app.weeks WHERE workspace_id = $1 AND week_start = $2::date FOR UPDATE',
          [workspaceId, W2],
        );
        await finalizer.query(
          'UPDATE app.weeks SET finalized_at = now() WHERE workspace_id = $1 AND week_start = $2::date',
          [workspaceId, W2],
        );

        const pending = assertOpen(workspaceId, [W2]).then(
          (value) => ({ status: 'fulfilled', value }) as const,
          (reason: unknown) => ({ status: 'rejected', reason }) as const,
        );
        void pending.then(() => {
          settled = true;
        });

        await waitForBlockedBackend(() => settled);
        expect(settled).toBe(false);

        await finalizer.query('COMMIT');
        outcome = await pending;
      } finally {
        await finalizer.query('ROLLBACK').catch(() => undefined);
        finalizer.release();
      }

      expect(outcome.status).toBe('rejected');
      expect((outcome as PromiseRejectedResult).reason).toBeInstanceOf(
        WeekFinalizedError,
      );
    }, 10_000);
  });

  describe('Workspace isolation (AC-6)', () => {
    it('finalizes one Workspace week without affecting the other with the same week_start (AC-6)', async () => {
      const a = await createUserWithWorkspace();
      const b = await createUserWithWorkspace();
      await insertWeek(a.workspaceId, W2, true);

      await expect(assertOpen(a.workspaceId, [W2])).rejects.toBeInstanceOf(
        WeekFinalizedError,
      );
      await expect(assertOpen(b.workspaceId, [W2])).resolves.toBeUndefined();

      expect(await weekRowsOf(a.workspaceId)).toEqual([
        { week_start: W2, finalized: true },
      ]);
      expect(await weekRowsOf(b.workspaceId)).toEqual(open(W2));
    });

    it('does not lock the row of another Workspace (AC-6)', async () => {
      const a = await createUserWithWorkspace();
      const b = await createUserWithWorkspace();
      await insertWeek(b.workspaceId, W2);
      const other = await db().connect();
      try {
        await other.query("SET lock_timeout = '300ms'");
        await unitOfWork.run(async (tx) => {
          await lock.assertOpen(a.workspaceId, [W2], tx);
          await expect(
            other.query(
              'SELECT 1 FROM app.weeks WHERE workspace_id = $1 AND week_start = $2::date FOR UPDATE',
              [b.workspaceId, W2],
            ),
          ).resolves.toMatchObject({ rowCount: 1 });
        });
      } finally {
        other.release();
      }
    });

    it('allows finalizing while the other Workspace is mid-mutation (AC-6)', async () => {
      const a = await createUserWithWorkspace();
      const b = await createUserWithWorkspace();
      await insertWeek(b.workspaceId, W2);

      await unitOfWork.run(async (tx) => {
        await lock.assertOpen(a.workspaceId, [W2], tx);
        await expect(finalizeWeek(b.workspaceId, W2)).resolves.toBeUndefined();
      });
    });
  });
});

describe('PrismaWeekRepository.finalizedAmong on PostgreSQL (int, US-04-05-api AC-2)', () => {
  let moduleRef: TestingModule;
  let unitOfWork: UnitOfWork;
  const repository = new PrismaWeekRepository();

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot(), WeeksModule],
    }).compile();
    await moduleRef.init();
    unitOfWork = moduleRef.get(UnitOfWork, { strict: false });
  });

  afterEach(cleanIdentity);

  afterAll(async () => {
    await moduleRef?.close();
    await closeIdentityDb();
  });

  const among = (workspaceId: string, weeks: string[]) =>
    unitOfWork.run((tx) => repository.finalizedAmong(workspaceId, weeks, tx));

  it('answers the finalized weeks only; an open week and a week without a row are absent (AC-2)', async () => {
    const user = await createUserWithWorkspace();
    const finalizedAt = new Date('2026-03-16T08:30:15.123Z');
    await insertWeek(user.workspaceId, W1, true, finalizedAt);
    await insertWeek(user.workspaceId, W2, false);

    const result = await among(user.workspaceId, [W1, W2, W3]);

    expect(result).toEqual([{ weekStart: W1, finalizedAt }]);
  });

  it('answers each week as YYYY-MM-DD for the given weeks only (AC-2)', async () => {
    const user = await createUserWithWorkspace();
    const finalizedAt = new Date('2026-03-30T23:59:59.999Z');
    await insertWeek(user.workspaceId, W1, true);
    await insertWeek(user.workspaceId, W3, true, finalizedAt);

    expect(await among(user.workspaceId, [W3])).toEqual([
      { weekStart: W3, finalizedAt },
    ]);
  });

  it('does not see a finalized week of another Workspace (AC-2)', async () => {
    const a = await createUserWithWorkspace();
    const b = await createUserWithWorkspace();
    await insertWeek(b.workspaceId, W1, true);

    expect(await among(a.workspaceId, [W1])).toEqual([]);
  });

  it('creates no week row, also for a week without one (AC-2)', async () => {
    const user = await createUserWithWorkspace();

    await among(user.workspaceId, [W1, W2]);

    expect(await weekRowsOf(user.workspaceId)).toEqual([]);
  });

  it('answers [] for no weeks (AC-2)', async () => {
    const user = await createUserWithWorkspace();

    expect(await among(user.workspaceId, [])).toEqual([]);
  });
});
