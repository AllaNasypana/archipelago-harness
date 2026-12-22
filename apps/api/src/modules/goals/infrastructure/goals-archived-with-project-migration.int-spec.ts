import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import type { PoolClient } from 'pg';
import {
  archivedWithProjectColumnExists,
  insertGoal,
} from '../../../../test/support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';

const MIGRATIONS = new URL('../../../../prisma/migrations/', import.meta.url);
const ARCHIVED_AT = new Date('2026-02-10T09:00:00.000Z');
const OWN_ARCHIVE = new Date('2026-02-01T08:00:00.000Z');
const SEEDED_AT = new Date('2026-01-01T00:00:00.000Z');

function migrationSql(): string | undefined {
  const dir = readdirSync(MIGRATIONS).find((name) =>
    name.endsWith('_archive_goals_with_project'),
  );
  return (
    dir && readFileSync(new URL(`${dir}/migration.sql`, MIGRATIONS), 'utf8')
  );
}

/**
 * Temp stand-ins for the three tables the migration touches (api-patterns §6). Both write tables
 * get a deferred constraint trigger, as the revision triggers are: an `ALTER` after a write in the
 * same transaction then fails with "pending trigger events".
 */
async function createTempTables(client: PoolClient): Promise<void> {
  await client.query('BEGIN');
  await client.query('SET LOCAL search_path TO pg_temp');
  await client.query(
    'CREATE TEMP TABLE projects (id uuid PRIMARY KEY, archived_at timestamptz)',
  );
  await client.query(
    `CREATE TEMP TABLE goals (
       id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
       workspace_id uuid NOT NULL,
       project_id uuid NOT NULL,
       name text NOT NULL,
       status text NOT NULL,
       archived_at timestamptz,
       version integer NOT NULL DEFAULT 1,
       updated_at timestamptz NOT NULL)`,
  );
  await client.query(
    `CREATE TEMP TABLE goal_transitions (
       id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
       workspace_id uuid NOT NULL,
       goal_id uuid NOT NULL,
       kind text NOT NULL,
       occurred_at timestamptz NOT NULL,
       created_at timestamptz NOT NULL DEFAULT now())`,
  );
  await client.query(
    `CREATE FUNCTION pg_temp.pending_event() RETURNS trigger LANGUAGE plpgsql
       AS $$ BEGIN RETURN NULL; END $$`,
  );
  for (const table of ['goals', 'goal_transitions']) {
    await client.query(
      `CREATE CONSTRAINT TRIGGER ${table}_pending AFTER INSERT OR UPDATE ON ${table}
         DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION pg_temp.pending_event()`,
    );
  }
}

describe('goals.archived_with_project migration (US-06-22-api AC-4, BR-009 D43, D-06-27, api-patterns §6)', () => {
  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
  });

  it('archives the unarchived Goals of archived Projects at the Project time with the mark, version + 1 and one archived row; every other row stays and gets mark false (AC-4)', async () => {
    const sql = migrationSql();
    expect(sql, 'migration *_archive_goals_with_project exists').toBeDefined();
    const client = await db().connect();
    try {
      await createTempTables(client);
      const workspace = randomUUID();
      const archivedProject = randomUUID();
      const activeProject = randomUUID();
      await client.query('INSERT INTO projects VALUES ($1, $2), ($3, NULL)', [
        archivedProject,
        ARCHIVED_AT,
        activeProject,
      ]);
      const goal = async (
        project: string,
        name: string,
        status: string,
        archivedAt: Date | null,
      ) => {
        const result = await client.query<{ id: string }>(
          `INSERT INTO goals (workspace_id, project_id, name, status, archived_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
          [workspace, project, name, status, archivedAt, SEEDED_AT],
        );
        return result.rows[0]!.id;
      };
      const active = await goal(archivedProject, 'Run', 'active', null);
      const completed = await goal(archivedProject, 'Swim', 'completed', null);
      const alone = await goal(archivedProject, 'Alone', 'active', OWN_ARCHIVE);
      const other = await goal(activeProject, 'Walk', 'active', null);
      await client.query(
        `INSERT INTO goal_transitions (workspace_id, goal_id, kind, occurred_at)
         VALUES ($1, $2, 'archived', $3)`,
        [workspace, alone, OWN_ARCHIVE],
      );
      const columns = 'id, status, archived_at, version, updated_at';
      const untouched = await client.query(
        `SELECT ${columns} FROM goals WHERE id = ANY($1) ORDER BY id`,
        [[alone, other]],
      );

      // The seed writes left pending events; the real migration runs on committed rows.
      await client.query('SET CONSTRAINTS ALL IMMEDIATE');
      await client.query('SET CONSTRAINTS ALL DEFERRED');
      await client.query(sql!);

      const rows = await client.query<{
        id: string;
        status: string;
        archived_at: Date | null;
        archived_with_project: boolean;
        version: number;
        stamped: boolean;
      }>(
        `SELECT id, status, archived_at, archived_with_project, version,
                updated_at = now() AS stamped
           FROM goals ORDER BY id`,
      );
      const byId = new Map(rows.rows.map((row) => [row.id, row]));
      for (const [id, status] of [
        [active, 'active'],
        [completed, 'completed'],
      ]) {
        expect(byId.get(id!)).toMatchObject({
          status,
          archived_at: ARCHIVED_AT,
          archived_with_project: true,
          version: 2,
          stamped: true,
        });
      }
      expect(rows.rows.filter((row) => row.archived_with_project)).toHaveLength(
        2,
      );
      expect(byId.get(alone)!.archived_with_project).toBe(false);
      expect(byId.get(other)!.archived_with_project).toBe(false);
      expect(
        (
          await client.query(
            `SELECT ${columns} FROM goals WHERE id = ANY($1) ORDER BY id`,
            [[alone, other]],
          )
        ).rows,
      ).toEqual(untouched.rows);
      const transitions = await client.query<{
        goal_id: string;
        kind: string;
        occurred_at: Date;
        workspace_id: string;
      }>(
        'SELECT goal_id, kind, occurred_at, workspace_id FROM goal_transitions ORDER BY goal_id, occurred_at',
      );
      expect(transitions.rows).toHaveLength(3);
      for (const id of [active, completed]) {
        expect(transitions.rows.filter((row) => row.goal_id === id)).toEqual([
          {
            goal_id: id,
            kind: 'archived',
            occurred_at: ARCHIVED_AT,
            workspace_id: workspace,
          },
        ]);
      }
      expect(transitions.rows.filter((row) => row.goal_id === alone)).toEqual([
        {
          goal_id: alone,
          kind: 'archived',
          occurred_at: OWN_ARCHIVE,
          workspace_id: workspace,
        },
      ]);
    } finally {
      await client.query('ROLLBACK');
      client.release();
    }
  });

  describe('the real column', () => {
    it('is boolean NOT NULL default false, with the CHECK that refuses the mark without archived_at (AC-4)', async () => {
      expect(
        await archivedWithProjectColumnExists(),
        'the migration adds goals.archived_with_project',
      ).toBe(true);
      const column = await db().query(
        `SELECT data_type, is_nullable, column_default FROM information_schema.columns
          WHERE table_schema = 'app' AND table_name = 'goals' AND column_name = 'archived_with_project'`,
      );
      expect(column.rows).toEqual([
        { data_type: 'boolean', is_nullable: 'NO', column_default: 'false' },
      ]);
      const check = await db().query(
        `SELECT 1 FROM pg_constraint
          WHERE conname = 'goals_archived_with_project_check' AND contype = 'c'`,
      );
      expect(check.rowCount).toBe(1);

      const user = await createUserWithWorkspace();
      const projectId = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Health',
        nameKey: 'health',
        priority: 1,
      });
      await expect(
        insertGoal({
          workspaceId: user.workspaceId,
          projectId,
          name: 'Run',
          nameKey: 'run',
          priority: 2,
          archivedWithProject: true,
        }),
      ).rejects.toThrow(/goals_archived_with_project_check/);
    });
  });
});
