import { readdirSync, readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import {
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import { WEEK_VECTORS } from '../../../../test/support/week-vectors.js';
import { weekContaining } from '../domain/week.js';

const MIGRATIONS = new URL('../../../../prisma/migrations/', import.meta.url);
const CHECK_NAME = 'workspace_time_zones_effective_from_week_monday_check';

function migrationSql(): string {
  const dir = readdirSync(MIGRATIONS).find((name) =>
    name.endsWith('_add_weeks_workspace_time_zones'),
  );
  if (!dir) {
    throw new Error(
      'Migration prisma/migrations/*_add_weeks_workspace_time_zones is missing',
    );
  }
  return readFileSync(new URL(`${dir}/migration.sql`, MIGRATIONS), 'utf8');
}

/** Temp stand-ins: a temp table cannot reference a permanent one, so the FK targets are temp too. */
async function createTempParents(client: PoolClient): Promise<void> {
  await client.query('BEGIN');
  await client.query('SET LOCAL search_path TO pg_temp');
  await client.query(
    'CREATE TEMP TABLE users (id uuid PRIMARY KEY, created_at timestamptz NOT NULL, time_zone text NOT NULL)',
  );
  await client.query('CREATE TEMP TABLE workspaces (id uuid PRIMARY KEY)');
  await client.query(
    `CREATE TEMP TABLE memberships (workspace_id uuid NOT NULL, user_id uuid NOT NULL, role text NOT NULL)`,
  );
}

async function seedOwner(
  client: PoolClient,
  createdAt: Date,
  timeZone: string,
): Promise<string> {
  const userId = randomUUID();
  const workspaceId = randomUUID();
  await client.query('INSERT INTO users VALUES ($1, $2, $3)', [
    userId,
    createdAt,
    timeZone,
  ]);
  await client.query('INSERT INTO workspaces VALUES ($1)', [workspaceId]);
  await client.query('INSERT INTO memberships VALUES ($1, $2, $3)', [
    workspaceId,
    userId,
    'OWNER',
  ]);
  return workspaceId;
}

describe('workspace_time_zones migration (US-03-11-api AC-4, D-03-32, api-patterns §6)', () => {
  afterAll(closeIdentityDb);

  it('gives every OWNER Workspace one row in its owner zone, whose week equals the domain weekContaining on the DST-edge vectors (AC-4)', async () => {
    const sql = migrationSql();
    const client = await db().connect();
    try {
      await createTempParents(client);
      const expected = new Map<string, (typeof WEEK_VECTORS)[number]>();
      for (const vector of WEEK_VECTORS) {
        expected.set(
          await seedOwner(client, vector.instant, vector.timeZone),
          vector,
        );
      }
      const ownerless = randomUUID();
      await client.query('INSERT INTO workspaces VALUES ($1)', [ownerless]);

      await client.query(sql);

      const rows = await client.query<{
        workspace_id: string;
        time_zone: string;
        week: string;
      }>(
        `SELECT workspace_id, time_zone, to_char(effective_from_week, 'YYYY-MM-DD') AS week
           FROM workspace_time_zones`,
      );
      expect(rows.rows).toHaveLength(WEEK_VECTORS.length);
      expect(rows.rows.map((row) => row.workspace_id)).not.toContain(ownerless);
      for (const row of rows.rows) {
        const vector = expected.get(row.workspace_id)!;
        expect(row.time_zone).toBe(vector.timeZone);
        expect(row.week).toBe(vector.monday);
        expect(row.week).toBe(weekContaining(vector.instant, vector.timeZone));
      }
    } finally {
      await client.query('ROLLBACK');
      client.release();
    }
  });

  it('fails when an owner has a zone PostgreSQL does not know (AC-4, D-03-32)', async () => {
    const sql = migrationSql();
    const client = await db().connect();
    try {
      await createTempParents(client);
      await seedOwner(client, new Date('2026-03-16T00:00:00Z'), 'Europe/Kyiv');
      await seedOwner(client, new Date('2026-03-16T00:00:00Z'), 'Mars/Olympus');

      await expect(client.query(sql)).rejects.toThrow(/Mars\/Olympus/);
    } finally {
      await client.query('ROLLBACK');
      client.release();
    }
  });

  it('creates app.workspace_time_zones with the planned columns (AC-4)', async () => {
    const columns = await db().query<{
      column_name: string;
      data_type: string;
      is_nullable: string;
      column_default: string | null;
    }>(
      `SELECT column_name, data_type, is_nullable, column_default
         FROM information_schema.columns
        WHERE table_schema = 'app' AND table_name = 'workspace_time_zones'
        ORDER BY column_name`,
    );

    expect(
      columns.rows.map(({ column_default, ...rest }) => ({
        ...rest,
        uuidV7: column_default?.startsWith('uuidv7()') ?? false,
      })),
    ).toEqual([
      {
        column_name: 'effective_from_week',
        data_type: 'date',
        is_nullable: 'NO',
        uuidV7: false,
      },
      {
        column_name: 'id',
        data_type: 'uuid',
        is_nullable: 'NO',
        uuidV7: true,
      },
      {
        column_name: 'time_zone',
        data_type: 'text',
        is_nullable: 'NO',
        uuidV7: false,
      },
      {
        column_name: 'workspace_id',
        data_type: 'uuid',
        is_nullable: 'NO',
        uuidV7: false,
      },
    ]);
  });

  it('declares a RESTRICT foreign key to workspaces, a unique (workspace_id, effective_from_week) and the Monday check (AC-4)', async () => {
    const fk = await db().query<{ on_delete: string; target: string }>(
      `SELECT confdeltype AS on_delete,
              (SELECT n.nspname || '.' || c.relname FROM pg_class c
                 JOIN pg_namespace n ON n.oid = c.relnamespace
                WHERE c.oid = confrelid) AS target
         FROM pg_constraint
        WHERE conrelid = 'app.workspace_time_zones'::regclass AND contype = 'f'`,
    );
    expect(fk.rows).toEqual([{ on_delete: 'r', target: 'app.workspaces' }]);

    const unique = await db().query<{ columns: string[] }>(
      `SELECT array_agg(a.attname::text ORDER BY k.ord) AS columns
         FROM pg_index i
         CROSS JOIN LATERAL unnest(i.indkey::int2[]) WITH ORDINALITY AS k(attnum, ord)
         JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = k.attnum
        WHERE i.indrelid = 'app.workspace_time_zones'::regclass
          AND i.indisunique AND NOT i.indisprimary
        GROUP BY i.indexrelid`,
    );
    expect(unique.rows).toEqual([
      { columns: ['workspace_id', 'effective_from_week'] },
    ]);

    const checks = await db().query<{ conname: string }>(
      `SELECT conname FROM pg_constraint
        WHERE conrelid = 'app.workspace_time_zones'::regclass AND contype = 'c'`,
    );
    expect(checks.rows).toEqual([{ conname: CHECK_NAME }]);
  });
});
