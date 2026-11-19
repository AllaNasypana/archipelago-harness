import { readdirSync, readFileSync } from 'node:fs';
import {
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';

const MIGRATIONS = new URL('../../../../prisma/migrations/', import.meta.url);

function migrationSql(): string {
  const dir = readdirSync(MIGRATIONS).find((name) =>
    name.endsWith('_add_registration_workspaces'),
  );
  if (!dir) {
    throw new Error(
      'Migration prisma/migrations/*_add_registration_workspaces is missing',
    );
  }
  return readFileSync(new URL(`${dir}/migration.sql`, MIGRATIONS), 'utf8');
}

describe('registration migration (US-01-03-api, api-patterns §6)', () => {
  afterAll(closeIdentityDb);

  // TEST_FIRST proved on PostgreSQL 18.6 as app_user that the whole file, including CREATE TYPE and
  // the FK to "users", runs inside pg_temp when search_path is pg_temp, so the file is run whole.
  it('backfills time_zone with UTC on existing rows, leaves terms_accepted_at null and creates the new tables only in pg_temp (AC-1, AC-6)', async () => {
    const sql = migrationSql();
    const client = await db().connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL search_path TO pg_temp');
      await client.query(
        'CREATE TEMP TABLE users (id uuid PRIMARY KEY, email text NOT NULL)',
      );
      await client.query(
        `INSERT INTO users (id, email) VALUES
           (gen_random_uuid(), 'alice@example.com'),
           (gen_random_uuid(), 'bob@example.com')`,
      );

      await client.query(sql);

      const rows = await client.query<{
        time_zone: string;
        terms_accepted_at: Date | null;
      }>('SELECT time_zone, terms_accepted_at FROM users');
      expect(rows.rows).toEqual([
        { time_zone: 'UTC', terms_accepted_at: null },
        { time_zone: 'UTC', terms_accepted_at: null },
      ]);

      const columns = await client.query<{
        attname: string;
        attnotnull: boolean;
      }>(
        `SELECT attname, attnotnull FROM pg_attribute
          WHERE attrelid = 'pg_temp.users'::regclass
            AND attname IN ('time_zone', 'terms_accepted_at')
          ORDER BY attname`,
      );
      expect(columns.rows).toEqual([
        { attname: 'terms_accepted_at', attnotnull: false },
        { attname: 'time_zone', attnotnull: true },
      ]);
      const defaults = await client.query(
        `SELECT 1 FROM pg_attrdef d JOIN pg_attribute a
           ON a.attrelid = d.adrelid AND a.attnum = d.adnum
          WHERE d.adrelid = 'pg_temp.users'::regclass AND a.attname = 'time_zone'`,
      );
      expect(defaults.rowCount).toBe(0);

      const created = await client.query<{ name: string; temp: boolean }>(
        `SELECT c.relname AS name, c.relnamespace = pg_my_temp_schema() AS temp
           FROM pg_class c
          WHERE c.relname IN ('workspaces', 'memberships')
            AND c.relnamespace = pg_my_temp_schema()
          ORDER BY c.relname`,
      );
      expect(created.rows).toEqual([
        { name: 'memberships', temp: true },
        { name: 'workspaces', temp: true },
      ]);
      const types = await client.query<{ typname: string }>(
        `SELECT typname FROM pg_type
          WHERE typnamespace = pg_my_temp_schema()
            AND typname IN ('workspace_kind', 'membership_role')
          ORDER BY typname`,
      );
      expect(types.rows.map((row) => row.typname)).toEqual([
        'membership_role',
        'workspace_kind',
      ]);
    } finally {
      await client.query('ROLLBACK');
      client.release();
    }
  });

  it('leaves app.users.time_zone text NOT NULL without default and terms_accepted_at a nullable timestamptz (AC-1, AC-6)', async () => {
    const columns = await db().query<{
      column_name: string;
      is_nullable: string;
      column_default: string | null;
      data_type: string;
    }>(
      `SELECT column_name, is_nullable, column_default, data_type
         FROM information_schema.columns
        WHERE table_schema = 'app' AND table_name = 'users'
          AND column_name IN ('time_zone', 'terms_accepted_at')
        ORDER BY column_name`,
    );

    expect(columns.rows).toEqual([
      {
        column_name: 'terms_accepted_at',
        is_nullable: 'YES',
        column_default: null,
        data_type: 'timestamp with time zone',
      },
      {
        column_name: 'time_zone',
        is_nullable: 'NO',
        column_default: null,
        data_type: 'text',
      },
    ]);
  });

  it('refuses a user row without time_zone with not-null violation 23502 (AC-6)', async () => {
    const email = 'notz@test.archipelago.local';
    try {
      await expect(
        db().query(
          `INSERT INTO app.users (email, email_normalized, full_name, created_at, updated_at)
           VALUES ($1, $1, 'No Zone', now(), now())`,
          [email],
        ),
      ).rejects.toMatchObject({ code: '23502' });
    } finally {
      // A row exists only if the insert wrongly succeeded; it must not outlive the test.
      await db().query('DELETE FROM app.users WHERE email_normalized = $1', [
        email,
      ]);
    }
  });

  it('declares the enums and enforces one membership per user and RESTRICT foreign keys on app.workspaces / app.memberships (C5)', async () => {
    const enums = await db().query<{ typname: string; labels: string[] }>(
      `SELECT t.typname, array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS labels
         FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid
        WHERE t.typnamespace = 'app'::regnamespace
          AND t.typname IN ('workspace_kind', 'membership_role')
        GROUP BY t.typname ORDER BY t.typname`,
    );
    expect(enums.rows).toEqual([
      { typname: 'membership_role', labels: ['OWNER'] },
      { typname: 'workspace_kind', labels: ['PERSONAL'] },
    ]);

    const client = await db().connect();
    try {
      await client.query('BEGIN');
      const user = await client.query<{ id: string }>(
        `INSERT INTO app.users (email, email_normalized, full_name, time_zone, created_at, updated_at)
         VALUES ('member@test.archipelago.local', 'member@test.archipelago.local', 'Member', 'UTC', now(), now())
         RETURNING id`,
      );
      const userId = user.rows[0]!.id;
      const workspaceIds: string[] = [];
      for (let i = 0; i < 2; i += 1) {
        const workspace = await client.query<{ id: string }>(
          `INSERT INTO app.workspaces (kind) VALUES ('PERSONAL') RETURNING id`,
        );
        workspaceIds.push(workspace.rows[0]!.id);
      }
      await client.query(
        `INSERT INTO app.memberships (workspace_id, user_id, role) VALUES ($1, $2, 'OWNER')`,
        [workspaceIds[0], userId],
      );

      await client.query('SAVEPOINT second_membership');
      await expect(
        client.query(
          `INSERT INTO app.memberships (workspace_id, user_id, role) VALUES ($1, $2, 'OWNER')`,
          [workspaceIds[1], userId],
        ),
      ).rejects.toMatchObject({ code: '23505' });
      await client.query('ROLLBACK TO SAVEPOINT second_membership');

      await client.query('SAVEPOINT delete_user');
      await expect(
        client.query('DELETE FROM app.users WHERE id = $1', [userId]),
      ).rejects.toMatchObject({ code: '23001' });
      await client.query('ROLLBACK TO SAVEPOINT delete_user');

      await client.query('SAVEPOINT delete_workspace');
      await expect(
        client.query('DELETE FROM app.workspaces WHERE id = $1', [
          workspaceIds[0],
        ]),
      ).rejects.toMatchObject({ code: '23001' });
      await client.query('ROLLBACK TO SAVEPOINT delete_workspace');
    } finally {
      await client.query('ROLLBACK');
      client.release();
    }
  });
});
