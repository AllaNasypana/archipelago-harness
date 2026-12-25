import type pg from 'pg';
import {
  accountRowsOf,
  moveBack,
  seedFullAccount,
  type Account,
  type Rows,
} from '../test/support/account-rows.js';
import { waitsForLock } from '../test/support/goal-status-race.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../test/support/identity-fixtures.js';

const NOW = new Date('2026-03-18T12:00:00.000Z');
const W = '2026-03-16';
const NEXT = '2026-03-23';
const PREVIOUS = '2026-03-09';

/** Another session with an open transaction, always rolled back and released at the end. */
async function withHolder(
  work: (holder: pg.PoolClient, pid: number) => Promise<void>,
) {
  const holder = await db().connect();
  try {
    await holder.query('BEGIN');
    const result = await holder.query<{ pid: number }>(
      'SELECT pg_backend_pid() AS pid',
    );
    await work(holder, result.rows[0]!.pid);
  } finally {
    await holder.query('ROLLBACK');
    holder.release();
  }
}

/** Starts a run; its outcome is a value, so a rejection is never left unhandled. */
function start(email: string, weeks = 1) {
  let settled = false;
  const outcome = moveBack(email, weeks, NOW)
    .then(
      () => ({ error: undefined }),
      (error: unknown) => ({ error: error as Error & { code?: string } }),
    )
    .finally(() => {
      settled = true;
    });
  return { outcome, settled: () => settled };
}

/** The Project and Goal `FOR SHARE`, as a product write holds them. */
async function holdProjectAndGoal(holder: pg.PoolClient, account: Account) {
  await holder.query('SELECT 1 FROM app.projects WHERE id = $1 FOR SHARE', [
    account.projectId,
  ]);
  await holder.query('SELECT 1 FROM app.goals WHERE id = $1 FOR SHARE', [
    account.goalId,
  ]);
}

const insertOpenWeek = (
  holder: pg.PoolClient,
  account: Account,
  weekStart: string,
) =>
  holder.query(
    'INSERT INTO app.weeks (workspace_id, week_start) VALUES ($1, $2::date)',
    [account.workspaceId, weekStart],
  );

const datesOf = async (
  table: 'weeks' | 'weekly_plans' | 'contributions',
  account: Account,
) => {
  const column = table === 'contributions' ? 'date' : 'week_start';
  const result = await db().query<{ value: string }>(
    `SELECT to_char(${column}, 'YYYY-MM-DD') AS value FROM app.${table}
      WHERE workspace_id = $1 ORDER BY ${column}`,
    [account.workspaceId],
  );
  return result.rows.map((row) => row.value);
};

const firstEventOf = async (account: Account): Promise<string> => {
  const result = await db().query<{ at: Date }>(
    `SELECT min(occurred_at) AS at FROM app.goal_progress_events WHERE workspace_id = $1`,
    [account.workspaceId],
  );
  return result.rows[0]!.at.toISOString();
};

/** The rows that existed in `before`, the Workspace revision apart. */
const known = (rows: Rows, before: Rows): Rows =>
  Object.fromEntries(
    Object.entries(before)
      .filter(([table]) => table !== 'workspaces')
      .map(([table, found]) => {
        const ids = new Set(found.map((row) => row.id));
        return [table, rows[table]!.filter((row) => ids.has(row.id))];
      }),
  );

describe('moveAccountBack with concurrent sessions (integration, US-00-41-api)', () => {
  afterEach(cleanIdentity);
  afterAll(closeIdentityDb);

  it('rolls back rows and trigger state when it times out after the trigger is off (AC-5)', async () => {
    const account = await seedFullAccount({ firstWeek: W });
    const before = await accountRowsOf(account.workspaceId);

    await withHolder(async (holder) => {
      // A row lock lets the ALTER through and stops the UPDATE of the Events.
      await holder.query(
        `SELECT 1 FROM app.goal_progress_events WHERE workspace_id = $1 LIMIT 1 FOR UPDATE`,
        [account.workspaceId],
      );

      const { error } = await start(account.email).outcome;

      expect(error).toMatchObject({ code: '55P03' });
    });

    expect(await accountRowsOf(account.workspaceId)).toEqual(before);
    await expect(
      db().query(
        'UPDATE app.goal_progress_events SET note = note WHERE workspace_id = $1',
        [account.workspaceId],
      ),
    ).rejects.toMatchObject({ code: '23001' });
  }, 20_000);

  it('runs two moves of one account one after the other (AC-5)', async () => {
    const account = await seedFullAccount({ firstWeek: W });

    const outcomes = await Promise.all([
      start(account.email).outcome,
      start(account.email).outcome,
    ]);

    expect(outcomes).toEqual([{ error: undefined }, { error: undefined }]);
    expect(await datesOf('weekly_plans', account)).toEqual(['2026-03-02']);
    expect(await datesOf('weeks', account)).toEqual(['2026-03-02']);
    expect(await firstEventOf(account)).toBe('2026-03-03T09:00:00.000Z');
  }, 20_000);

  it('moves two accounts at once, each by its own number of weeks (AC-5)', async () => {
    const first = await seedFullAccount({ firstWeek: W });
    const second = await seedFullAccount({ firstWeek: W });

    const outcomes = await Promise.all([
      start(first.email, 1).outcome,
      start(second.email, 3).outcome,
    ]);

    expect(outcomes).toEqual([{ error: undefined }, { error: undefined }]);
    expect(await datesOf('weekly_plans', first)).toEqual(['2026-03-09']);
    expect(await datesOf('weekly_plans', second)).toEqual(['2026-02-23']);
    expect(await firstEventOf(first)).toBe('2026-03-10T09:00:00.000Z');
    expect(await firstEventOf(second)).toBe('2026-02-24T09:00:00.000Z');
  }, 20_000);

  it('judges a plan confirmed while it waits and refuses it (E8, AC-5)', async () => {
    const account = await seedFullAccount({ firstWeek: W });
    const before = await accountRowsOf(account.workspaceId);

    await withHolder(async (holder, pid) => {
      // The confirm of the next week, in the order of the product write.
      await insertOpenWeek(holder, account, NEXT);
      await holdProjectAndGoal(holder, account);
      const run = start(account.email);
      expect(await waitsForLock(pid, run.settled)).toBe(true);
      const plan = await holder.query<{ id: string }>(
        `INSERT INTO app.weekly_plans (workspace_id, week_start) VALUES ($1, $2::date)
         RETURNING id`,
        [account.workspaceId, NEXT],
      );
      await holder.query(
        `INSERT INTO app.weekly_plan_versions (workspace_id, plan_id, number, confirmed_at)
         VALUES ($1, $2, 1, $3)`,
        [account.workspaceId, plan.rows[0]!.id, NOW],
      );
      await holder.query('COMMIT');

      const { error } = await run.outcome;

      expect(error?.message).toBe(
        'the account would keep a plan in the current or a later week',
      );
    });

    expect(known(await accountRowsOf(account.workspaceId), before)).toEqual(
      known(before, before),
    );
    expect(await datesOf('weekly_plans', account)).toEqual([W, NEXT]);
    expect(await datesOf('weeks', account)).toEqual([W, NEXT]);
  }, 20_000);

  it('moves a Contribution committed while it waits, with its week row (AC-5)', async () => {
    const account = await seedFullAccount({ firstWeek: W });

    await withHolder(async (holder, pid) => {
      await insertOpenWeek(holder, account, PREVIOUS);
      await holdProjectAndGoal(holder, account);
      await holder.query(
        `INSERT INTO app.contributions (workspace_id, goal_id, date, duration_minutes, request_id)
         VALUES ($1, $2, '2026-03-10', 30, gen_random_uuid())`,
        [account.workspaceId, account.goalId],
      );
      const run = start(account.email);
      expect(await waitsForLock(pid, run.settled)).toBe(true);
      await holder.query('COMMIT');

      expect(await run.outcome).toEqual({ error: undefined });
    });

    expect(await datesOf('weeks', account)).toEqual([
      '2026-03-02',
      '2026-03-09',
    ]);
    expect(await datesOf('contributions', account)).toEqual([
      '2026-03-03',
      '2026-03-10',
    ]);
  }, 20_000);

  it('ends at the lock timeout when an uncommitted week row holds the target (AC-5)', async () => {
    const account = await seedFullAccount({ firstWeek: W });
    const before = await accountRowsOf(account.workspaceId);

    await withHolder(async (holder) => {
      await insertOpenWeek(holder, account, PREVIOUS);

      const { error } = await start(account.email).outcome;

      expect(error).toMatchObject({ code: '55P03' });
    });

    expect(await accountRowsOf(account.workspaceId)).toEqual(before);
  }, 20_000);

  it('moves an account without Events while another one has an uncommitted Event (AC-5)', async () => {
    const account = await seedFullAccount({ firstWeek: W, events: false });
    const other = await seedFullAccount({ firstWeek: W });

    await withHolder(async (holder) => {
      // Holds the table lock that would stop an ALTER TABLE.
      await holder.query(
        `INSERT INTO app.goal_progress_events
           (workspace_id, goal_id, previous_progress, new_progress, occurred_at)
         VALUES ($1, $2, 20, 30, $3)`,
        [other.workspaceId, other.goalId, NOW],
      );

      expect(await start(account.email).outcome).toEqual({ error: undefined });
    });

    expect(await datesOf('weekly_plans', account)).toEqual(['2026-03-09']);
  }, 20_000);
});
