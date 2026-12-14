import { insertGoal } from '../../../../test/support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
  deleteProgressEventsOf,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';

const REFUSED = '23001';
const LOCK_TIMEOUT = '55P03';
const FRAME = 'app.goal_progress_events is append-only:';
const UPDATE_MESSAGE = `${FRAME} UPDATE refused`;
const DELETE_MESSAGE = `${FRAME} DELETE refused`;
const TRUNCATE_MESSAGE = `${FRAME} TRUNCATE refused`;
const AT = new Date('2026-03-04T05:06:07.123Z');

interface Seeded {
  workspaceId: string;
  goalId: string;
  eventIds: string[];
}

interface DbError {
  code?: string;
  message?: string;
}

/** The error a statement raised, or undefined when it ran; the assertion then states the AC. */
async function errorOf(
  statement: Promise<unknown>,
): Promise<DbError | undefined> {
  try {
    await statement;
    return undefined;
  } catch (error) {
    return error as DbError;
  }
}

const eventRows = async (workspaceId: string) =>
  (
    await db().query(
      'SELECT * FROM app.goal_progress_events WHERE workspace_id = $1 ORDER BY id',
      [workspaceId],
    )
  ).rows;

const eventCount = async (workspaceId: string): Promise<number> =>
  (await eventRows(workspaceId)).length;

/** Both triggers of the table by name; only their state is read here, never changed. */
async function triggerStates(): Promise<Record<string, string>> {
  const result = await db().query<{ tgname: string; tgenabled: string }>(
    `SELECT tgname, tgenabled FROM pg_trigger
     WHERE tgrelid = 'app.goal_progress_events'::regclass AND NOT tgisinternal`,
  );
  return Object.fromEntries(
    result.rows.map((row) => [row.tgname, row.tgenabled]),
  );
}

const BOTH_ON = {
  goal_progress_events_refuse_row_change: 'O',
  goal_progress_events_refuse_truncate: 'O',
  goal_progress_events_bump_workspace_revision: 'O',
};

describe('goal_progress_events refuses any change (int, US-05-08-api)', () => {
  afterEach(cleanIdentity);

  afterAll(closeIdentityDb);

  async function seed(eventCount = 1): Promise<Seeded> {
    const user = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const goalId = await insertGoal({
      workspaceId: user.workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      progress: 40,
    });
    const eventIds: string[] = [];
    for (let index = 0; index < eventCount; index += 1) {
      const result = await db().query<{ id: string }>(
        `INSERT INTO app.goal_progress_events
           (workspace_id, goal_id, previous_progress, new_progress, note, occurred_at)
         VALUES ($1, $2, 40, 60, 'After the run', $3) RETURNING id`,
        [user.workspaceId, goalId, new Date(AT.getTime() + index * 1000)],
      );
      eventIds.push(result.rows[0]!.id);
    }
    return { workspaceId: user.workspaceId, goalId, eventIds };
  }

  describe('UPDATE (AC-1)', () => {
    it.each([
      ['a same-value write', 'SET note = note'],
      ['a changed progress that passes every CHECK', 'SET new_progress = 70'],
      ['a changed occurred_at', 'SET occurred_at = now()'],
      ['a changed id', 'SET id = uuidv7()'],
    ])(
      'refuses %s and leaves the row as it was (AC-1)',
      async (_name, assignment) => {
        const seeded = await seed();
        const before = await eventRows(seeded.workspaceId);

        const error = await errorOf(
          db().query(
            `UPDATE app.goal_progress_events ${assignment} WHERE id = $1`,
            [seeded.eventIds[0]],
          ),
        );

        expect(error?.code).toBe(REFUSED);
        expect(error?.message).toBe(UPDATE_MESSAGE);
        expect(await eventRows(seeded.workspaceId)).toEqual(before);
      },
    );
  });

  describe('DELETE (AC-2)', () => {
    it.each([
      ['id', (s: Seeded) => ({ where: 'id = $1', value: s.eventIds[0] })],
      [
        'workspace_id',
        (s: Seeded) => ({ where: 'workspace_id = $1', value: s.workspaceId }),
      ],
    ])(
      'refuses a DELETE by %s and the rows remain (AC-2)',
      async (_name, target) => {
        const seeded = await seed(2);
        const before = await eventRows(seeded.workspaceId);
        const { where, value } = target(seeded);

        const error = await errorOf(
          db().query(`DELETE FROM app.goal_progress_events WHERE ${where}`, [
            value,
          ]),
        );

        expect(error?.code).toBe(REFUSED);
        expect(error?.message).toBe(DELETE_MESSAGE);
        expect(await eventRows(seeded.workspaceId)).toEqual(before);
      },
    );
  });

  describe('whole-table clear (AC-5)', () => {
    it('refuses a whole-table clear and every row remains (AC-5)', async () => {
      const seeded = await seed(2);
      const before = await eventRows(seeded.workspaceId);
      const client = await db().connect();
      let error: DbError | undefined;
      try {
        await client.query('BEGIN');
        await client.query('SAVEPOINT s');
        error = await errorOf(
          client.query('TRUNCATE app.goal_progress_events'),
        );
        await client.query('ROLLBACK TO s');
        expect(
          (await client.query('SELECT 1 FROM app.goal_progress_events'))
            .rowCount,
        ).toBe(before.length);
      } finally {
        await client.query('ROLLBACK');
        client.release();
      }

      expect(error?.code).toBe(REFUSED);
      expect(error?.message).toBe(TRUNCATE_MESSAGE);
      expect(await eventRows(seeded.workspaceId)).toEqual(before);
    });
  });

  describe('deleteProgressEventsOf (AC-4)', () => {
    /** A second client that holds a lock; it always rolls back and is released. */
    async function holding(
      lock: string,
      run: () => Promise<void>,
    ): Promise<void> {
      const holder = await db().connect();
      try {
        await holder.query('BEGIN');
        await holder.query(lock);
        await run();
      } finally {
        await holder.query('ROLLBACK');
        holder.release();
      }
    }

    it('removes only the given Workspace Events and the row trigger is on again (AC-4)', async () => {
      const a = await seed(2);
      const b = await seed(2);
      const beforeB = await eventRows(b.workspaceId);

      await deleteProgressEventsOf([a.workspaceId]);

      expect(await eventCount(a.workspaceId)).toBe(0);
      expect(await eventRows(b.workspaceId)).toEqual(beforeB);
      expect(await triggerStates()).toEqual(BOTH_ON);
      const error = await errorOf(
        db().query('DELETE FROM app.goal_progress_events WHERE id = $1', [
          b.eventIds[0],
        ]),
      );
      expect(error?.code).toBe(REFUSED);
    });

    it('rejects on a lock wait past its timeout, both triggers stay on, nothing is removed (AC-4)', async () => {
      const a = await seed(2);

      await holding(
        'LOCK TABLE app.goal_progress_events IN ROW EXCLUSIVE MODE',
        async () => {
          const error = await errorOf(deleteProgressEventsOf([a.workspaceId]));
          expect(error?.code).toBe(LOCK_TIMEOUT);
        },
      );

      expect(await triggerStates()).toEqual(BOTH_ON);
      expect(await eventCount(a.workspaceId)).toBe(2);
    });

    it('touches no trigger when there is nothing to delete, even under a lock (AC-4)', async () => {
      const c = await createUserWithWorkspace();

      await holding(
        'LOCK TABLE app.goal_progress_events IN ROW EXCLUSIVE MODE',
        async () => {
          await expect(
            deleteProgressEventsOf([c.workspaceId]),
          ).resolves.toBeUndefined();
          await expect(deleteProgressEventsOf([])).resolves.toBeUndefined();
        },
      );

      expect(await triggerStates()).toEqual(BOTH_ON);
    });

    it('puts the trigger back and removes nothing when the DELETE fails after the switch (AC-4)', async () => {
      const a = await seed(2);
      const b = await seed(1);

      await holding(
        `SELECT 1 FROM app.goal_progress_events WHERE id = '${a.eventIds[0]}' FOR UPDATE`,
        async () => {
          const error = await errorOf(deleteProgressEventsOf([a.workspaceId]));
          expect(error?.code).toBe(LOCK_TIMEOUT);
        },
      );

      expect(await triggerStates()).toEqual(BOTH_ON);
      expect(await eventCount(a.workspaceId)).toBe(2);
      const error = await errorOf(
        db().query('DELETE FROM app.goal_progress_events WHERE id = $1', [
          b.eventIds[0],
        ]),
      );
      expect(error?.code).toBe(REFUSED);
    });

    it('leaves no Event, Goal or Workspace of the tracked users after cleanIdentity (AC-4)', async () => {
      const seeded = await seed(2);

      await cleanIdentity();

      const count = async (table: string, column: string) =>
        (
          await db().query<{ n: string }>(
            `SELECT count(*) AS n FROM app.${table} WHERE ${column} = $1`,
            [seeded.workspaceId],
          )
        ).rows[0]!.n;
      expect(await count('goal_progress_events', 'workspace_id')).toBe('0');
      expect(await count('goals', 'workspace_id')).toBe('0');
      expect(await count('workspaces', 'id')).toBe('0');
    });
  });
});
