import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { insertContribution } from '../../../../test/support/contribution-fixtures.js';
import {
  insertGoal,
  insertProgressEvent,
} from '../../../../test/support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  db,
  deleteProgressEventsOf,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import { insertWeek } from '../../../../test/support/week-fixtures.js';

const TABLES = [
  'memberships',
  'projects',
  'goals',
  'goal_transitions',
  'goal_progress_events',
  'workspace_time_zones',
  'weeks',
  'contributions',
];
const AT = new Date('2026-03-04T05:06:07.123Z');
const REFUSED = '23001';
// ROW 1 + INSERT 4 + DELETE 8 + UPDATE 16; no BEFORE (2), TRUNCATE (32) or INSTEAD (64) bit.
const ROW_AFTER_IUD = 29;

type Queryable = Pick<pg.Pool, 'query'>;

/** The revision of one Workspace as a committed reader sees it. */
async function revisionOf(workspaceId: string): Promise<bigint> {
  const result = await db().query<{ revision: string }>(
    'SELECT revision::text AS revision FROM app.workspaces WHERE id = $1',
    [workspaceId],
  );
  return BigInt(result.rows[0]!.revision);
}

async function codeOf(
  statement: Promise<unknown>,
): Promise<string | undefined> {
  try {
    await statement;
    return undefined;
  } catch (error) {
    return (error as { code?: string }).code ?? 'unknown';
  }
}

interface Fixture {
  w: string;
  v: string;
  projectId: string;
  goalId: string;
  extraUserId: string;
}

async function seed(): Promise<Fixture> {
  const owner = await createUserWithWorkspace();
  const other = await createUserWithWorkspace();
  const projectId = await insertProject({
    workspaceId: owner.workspaceId,
    name: 'Seed',
    nameKey: 'seed',
    priority: 1,
  });
  const goalId = await insertGoal({
    workspaceId: owner.workspaceId,
    projectId,
    name: 'Seed goal',
    nameKey: 'seed goal',
    priority: 1,
  });
  // A user without a Workspace: the memberships case writes its membership, never the owner's.
  const extra = await createUser({ passwordHash: 'fake$pw' });
  return {
    w: owner.workspaceId,
    v: other.workspaceId,
    projectId,
    goalId,
    extraUserId: extra.id,
  };
}

interface TableCase {
  table: string;
  insert: (f: Fixture) => Promise<string>;
  /** `null`: the table refuses the change (D-05-09), covered elsewhere. */
  update: ((f: Fixture, id: string) => Promise<unknown>) | null;
  remove: (f: Fixture, id: string) => Promise<unknown>;
}

const byId = (table: string) => `DELETE FROM app.${table} WHERE id = $1`;
const insertedId = async (sql: string, params: unknown[]): Promise<string> =>
  (await db().query<{ id: string }>(sql, params)).rows[0]!.id;

const CASES: TableCase[] = [
  {
    table: 'memberships',
    insert: (f) =>
      insertedId(
        `INSERT INTO app.memberships (workspace_id, user_id, role)
         VALUES ($1, $2, 'OWNER') RETURNING id`,
        [f.w, f.extraUserId],
      ),
    update: (_f, id) =>
      db().query(
        'UPDATE app.memberships SET created_at = now() WHERE id = $1',
        [id],
      ),
    remove: (_f, id) => db().query(byId('memberships'), [id]),
  },
  {
    table: 'projects',
    insert: (f) =>
      insertProject({
        workspaceId: f.w,
        name: 'Other',
        nameKey: 'other',
        priority: 2,
      }),
    update: (_f, id) =>
      db().query("UPDATE app.projects SET description = 'x' WHERE id = $1", [
        id,
      ]),
    remove: (_f, id) => db().query(byId('projects'), [id]),
  },
  {
    table: 'goals',
    insert: (f) =>
      insertGoal({
        workspaceId: f.w,
        projectId: f.projectId,
        name: 'Other goal',
        nameKey: 'other goal',
        priority: 2,
      }),
    update: (_f, id) =>
      db().query("UPDATE app.goals SET description = 'x' WHERE id = $1", [id]),
    remove: (_f, id) => db().query(byId('goals'), [id]),
  },
  {
    table: 'goal_transitions',
    insert: (f) =>
      insertedId(
        `INSERT INTO app.goal_transitions (workspace_id, goal_id, kind, occurred_at)
         VALUES ($1, $2, 'archived', $3) RETURNING id`,
        [f.w, f.goalId, AT],
      ),
    update: (_f, id) =>
      db().query(
        "UPDATE app.goal_transitions SET kind = 'restored' WHERE id = $1",
        [id],
      ),
    remove: (_f, id) => db().query(byId('goal_transitions'), [id]),
  },
  {
    table: 'goal_progress_events',
    insert: (f) =>
      insertProgressEvent({
        workspaceId: f.w,
        goalId: f.goalId,
        previousProgress: 0,
        newProgress: 10,
        occurredAt: AT,
      }),
    update: null,
    // The cleanup helper is the only way past the D-05-09 trigger.
    remove: (f) => deleteProgressEventsOf([f.w]),
  },
  {
    table: 'workspace_time_zones',
    insert: (f) =>
      insertedId(
        `INSERT INTO app.workspace_time_zones (workspace_id, time_zone, effective_from_week)
         VALUES ($1, 'Europe/Kyiv', '2000-01-10') RETURNING id`,
        [f.w],
      ),
    update: (_f, id) =>
      db().query(
        "UPDATE app.workspace_time_zones SET time_zone = 'Asia/Tokyo' WHERE id = $1",
        [id],
      ),
    remove: (_f, id) => db().query(byId('workspace_time_zones'), [id]),
  },
  {
    table: 'weeks',
    insert: (f) =>
      insertedId(
        `INSERT INTO app.weeks (workspace_id, week_start)
         VALUES ($1, '2026-03-16'::date) RETURNING id`,
        [f.w],
      ),
    update: (_f, id) =>
      db().query('UPDATE app.weeks SET finalized_at = now() WHERE id = $1', [
        id,
      ]),
    remove: (_f, id) => db().query(byId('weeks'), [id]),
  },
  {
    table: 'contributions',
    insert: (f) =>
      insertContribution({
        workspaceId: f.w,
        goalId: f.goalId,
        date: '2026-03-10',
      }),
    update: (_f, id) =>
      db().query(
        'UPDATE app.contributions SET duration_minutes = 45 WHERE id = $1',
        [id],
      ),
    remove: (_f, id) => db().query(byId('contributions'), [id]),
  },
];

/** Tables with a `workspace_id` that have no revision trigger, or a wrong one (AC-2). */
async function tablesWithoutTrigger(client: Queryable): Promise<string[]> {
  const result = await client.query<{ table_name: string }>(
    `SELECT c.table_name
       FROM information_schema.columns c
       JOIN information_schema.tables it
         ON it.table_schema = c.table_schema AND it.table_name = c.table_name
        AND it.table_type = 'BASE TABLE'
      WHERE c.table_schema = 'app' AND c.column_name = 'workspace_id'
        AND (SELECT count(*)
               FROM pg_trigger t
               JOIN pg_proc p ON p.oid = t.tgfoid
              WHERE t.tgrelid = format('%I.%I', c.table_schema, c.table_name)::regclass
                AND NOT t.tgisinternal
                AND p.proname = 'workspaces_bump_revision'
                AND p.pronamespace = 'app'::regnamespace
                AND t.tgenabled = 'O' AND t.tgdeferrable AND t.tginitdeferred
                AND t.tgtype = $1) <> 1
      ORDER BY c.table_name`,
    [ROW_AFTER_IUD],
  );
  return result.rows.map((row) => row.table_name);
}

async function tablesWithTrigger(): Promise<string[]> {
  const result = await db().query<{ table_name: string }>(
    `SELECT DISTINCT c.relname AS table_name
       FROM pg_trigger t
       JOIN pg_proc p ON p.oid = t.tgfoid
       JOIN pg_class c ON c.oid = t.tgrelid
      WHERE p.proname = 'workspaces_bump_revision'
        AND p.pronamespace = 'app'::regnamespace AND NOT t.tgisinternal`,
  );
  return result.rows.map((row) => row.table_name);
}

describe('workspace revision triggers (int, US-05-13-api)', () => {
  afterEach(cleanIdentity);

  afterAll(closeIdentityDb);

  describe('every write of a Workspace table raises its revision after commit (AC-1)', () => {
    it.each(CASES)(
      'insert into $table raises the revision of W and leaves V (AC-1)',
      async (tableCase) => {
        const f = await seed();
        const [w, v] = [await revisionOf(f.w), await revisionOf(f.v)];

        await tableCase.insert(f);

        expect(await revisionOf(f.w)).toBeGreaterThan(w);
        expect(await revisionOf(f.v)).toBe(v);
      },
    );

    it.each(CASES.filter((tableCase) => tableCase.update))(
      'update of $table raises the revision of W and leaves V (AC-1)',
      async (tableCase) => {
        const f = await seed();
        const id = await tableCase.insert(f);
        const [w, v] = [await revisionOf(f.w), await revisionOf(f.v)];

        await tableCase.update!(f, id);

        expect(await revisionOf(f.w)).toBeGreaterThan(w);
        expect(await revisionOf(f.v)).toBe(v);
      },
    );

    it.each(CASES)(
      'delete from $table raises the revision of W and leaves V (AC-1)',
      async (tableCase) => {
        const f = await seed();
        const id = await tableCase.insert(f);
        const [w, v] = [await revisionOf(f.w), await revisionOf(f.v)];

        await tableCase.remove(f, id);

        expect(await revisionOf(f.w)).toBeGreaterThan(w);
        expect(await revisionOf(f.v)).toBe(v);
      },
    );

    it('raises both Workspaces when a project moves from W to V (AC-1)', async () => {
      const f = await seed();
      const id = await insertProject({
        workspaceId: f.w,
        name: 'Mover',
        nameKey: 'mover',
        priority: 3,
      });
      const [w, v] = [await revisionOf(f.w), await revisionOf(f.v)];

      await db().query(
        'UPDATE app.projects SET workspace_id = $2 WHERE id = $1',
        [id, f.v],
      );

      expect(await revisionOf(f.w)).toBeGreaterThan(w);
      expect(await revisionOf(f.v)).toBeGreaterThan(v);
    });

    it('leaves the revision unchanged for a rolled-back write, then raises it for a committed one (AC-1)', async () => {
      const f = await seed();
      const before = await revisionOf(f.w);
      const client = await db().connect();
      try {
        await client.query('BEGIN');
        await client.query(
          `INSERT INTO app.projects (workspace_id, name, name_key, priority)
           VALUES ($1, 'Ghost', 'ghost', 1)`,
          [f.w],
        );
        await client.query('ROLLBACK');
      } finally {
        client.release();
      }
      expect(await revisionOf(f.w)).toBe(before);

      await insertProject({
        workspaceId: f.w,
        name: 'Real',
        nameKey: 'real',
        priority: 1,
      });

      expect(await revisionOf(f.w)).toBeGreaterThan(before);
    });

    it('leaves the revision unchanged when no row is written, then raises it for a row (AC-1)', async () => {
      const f = await seed();
      await insertWeek(f.w, '2026-03-16');
      const eventId = await insertProgressEvent({
        workspaceId: f.w,
        goalId: f.goalId,
        previousProgress: 0,
        newProgress: 10,
        occurredAt: AT,
      });
      const before = await revisionOf(f.w);

      await db().query(
        `INSERT INTO app.weeks (workspace_id, week_start)
         VALUES ($1, '2026-03-16'::date) ON CONFLICT DO NOTHING`,
        [f.w],
      );
      await db().query(
        "UPDATE app.projects SET description = 'x' WHERE id = $1",
        [randomUUID()],
      );
      await db().query('DELETE FROM app.goals WHERE id = $1', [randomUUID()]);
      const refused = await codeOf(
        db().query(
          'UPDATE app.goal_progress_events SET note = $2 WHERE id = $1',
          [eventId, 'edited'],
        ),
      );
      expect(refused).toBe(REFUSED);
      expect(await revisionOf(f.w)).toBe(before);

      await insertWeek(f.w, '2026-03-23');

      expect(await revisionOf(f.w)).toBeGreaterThan(before);
    });
  });

  describe('the catalog (AC-2)', () => {
    it('gives every table with workspace_id exactly one deferred row-level revision trigger, the eight tables among them (AC-2)', async () => {
      expect(await tablesWithoutTrigger(db())).toEqual([]);
      expect(await tablesWithTrigger()).toEqual(expect.arrayContaining(TABLES));
    });

    it('reports a table created without the trigger, and only that one (AC-2)', async () => {
      const client = await db().connect();
      try {
        await client.query('BEGIN');
        await client.query(
          'CREATE TABLE app.revision_probe (workspace_id uuid)',
        );
        expect(await tablesWithoutTrigger(client)).toEqual(['revision_probe']);
      } finally {
        await client.query('ROLLBACK');
        client.release();
      }
    });
  });

  describe('lock order (AC-7)', () => {
    async function pidOf(client: pg.PoolClient): Promise<number> {
      const result = await client.query<{ pid: number }>(
        'SELECT pg_backend_pid() AS pid',
      );
      return result.rows[0]!.pid;
    }

    async function waitUntilBlocked(pid: number): Promise<void> {
      for (let attempt = 0; attempt < 60; attempt++) {
        const result = await db().query(
          `SELECT 1 FROM pg_stat_activity WHERE pid = $1 AND wait_event_type = 'Lock'`,
          [pid],
        );
        if (result.rowCount === 1) return;
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      throw new Error('the second transaction never waited for the goal lock');
    }

    it('lets a week insert, a goal lock and a goal update on one Workspace commit without a deadlock (AC-7)', async () => {
      const f = await seed();
      const before = await revisionOf(f.w);
      const timeout = await db().query<{ ms: number }>(
        `SELECT setting::int AS ms FROM pg_settings WHERE name = 'deadlock_timeout'`,
      );
      const lockTimeoutMs = 5000;
      expect(timeout.rows[0]!.ms).toBeLessThan(lockTimeoutMs);
      const t1 = await db().connect();
      const t2 = await db().connect();
      const errors: (string | undefined)[] = [];
      let seenByT1: bigint | undefined;
      let committedWhenT2Read: bigint | undefined;
      let seenByT2: bigint | undefined;
      const readOwn = async (client: pg.PoolClient): Promise<bigint> =>
        BigInt(
          (
            await client.query<{ revision: string }>(
              'SELECT revision::text AS revision FROM app.workspaces WHERE id = $1',
              [f.w],
            )
          ).rows[0]!.revision,
        );
      try {
        for (const client of [t1, t2]) {
          await client.query('BEGIN');
          await client.query(`SET LOCAL lock_timeout = '${lockTimeoutMs}ms'`);
        }
        const t2Pid = await pidOf(t2);
        // (1) T2 writes a week row.
        errors.push(
          await codeOf(
            t2.query(
              `INSERT INTO app.weeks (workspace_id, week_start)
               VALUES ($1, '2026-03-16'::date)`,
              [f.w],
            ),
          ),
        );
        // (2) T1 locks the Goal FOR SHARE and inserts a Contribution.
        errors.push(
          await codeOf(
            t1.query('SELECT 1 FROM app.goals WHERE id = $1 FOR SHARE', [
              f.goalId,
            ]),
          ),
        );
        errors.push(
          await codeOf(
            t1.query(
              `INSERT INTO app.contributions
                 (workspace_id, goal_id, date, duration_minutes, request_id)
               VALUES ($1, $2, '2026-03-10'::date, 30, $3)`,
              [f.w, f.goalId, randomUUID()],
            ),
          ),
        );
        // (3) T2 updates that Goal and waits for T1.
        const t2Update = codeOf(
          t2.query("UPDATE app.goals SET description = 'x' WHERE id = $1", [
            f.goalId,
          ]),
        );
        await waitUntilBlocked(t2Pid);
        seenByT1 = await readOwn(t1);
        // (4) T1 commits, then T2 goes on and commits.
        errors.push(await codeOf(t1.query('COMMIT')));
        errors.push(await t2Update);
        committedWhenT2Read = await revisionOf(f.w);
        seenByT2 = await readOwn(t2);
        errors.push(await codeOf(t2.query('COMMIT')));
      } finally {
        for (const client of [t1, t2]) {
          await client.query('ROLLBACK').catch(() => undefined);
          client.release();
        }
      }

      expect(errors.filter((code) => code !== undefined)).toEqual([]);
      expect(seenByT1).toBe(before);
      expect(seenByT2).toBe(committedWhenT2Read);
      expect(await revisionOf(f.w)).toBeGreaterThanOrEqual(before + 2n);
    });
  });
});
