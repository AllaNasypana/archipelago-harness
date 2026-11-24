import { readdirSync, readFileSync } from 'node:fs';
import {
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';

const MIGRATIONS = new URL('../../../../prisma/migrations/', import.meta.url);

function migrationSql(): string {
  const dir = readdirSync(MIGRATIONS).find((name) =>
    name.endsWith('_add_identity_users_full_name'),
  );
  if (!dir) {
    throw new Error(
      'Migration prisma/migrations/*_add_identity_users_full_name is missing',
    );
  }
  return readFileSync(new URL(`${dir}/migration.sql`, MIGRATIONS), 'utf8');
}

describe('users.full_name migration (D-01-17)', () => {
  afterAll(closeIdentityDb);

  it('backfills existing rows with the email part before the first @ and makes the column NOT NULL without default (AC-5)', async () => {
    const sql = migrationSql();
    const client = await db().connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL search_path TO pg_temp');
      await client.query(
        'CREATE TEMP TABLE users (id uuid, email text NOT NULL)',
      );
      await client.query(
        `INSERT INTO users (id, email) VALUES
           (gen_random_uuid(), 'alice@example.com'),
           (gen_random_uuid(), 'Mixed.Case@Example.com'),
           (gen_random_uuid(), 'a@b@c.example'),
           (gen_random_uuid(), 'x@y')`,
      );

      await client.query(sql);

      const names = await client.query<{ email: string; full_name: string }>(
        'SELECT email, full_name FROM users ORDER BY email',
      );
      expect(
        Object.fromEntries(names.rows.map((r) => [r.email, r.full_name])),
      ).toEqual({
        'alice@example.com': 'alice',
        'Mixed.Case@Example.com': 'Mixed.Case',
        'a@b@c.example': 'a',
        'x@y': 'x',
      });

      const column = await client.query<{ attnotnull: boolean }>(
        `SELECT attnotnull FROM pg_attribute
         WHERE attrelid = 'pg_temp.users'::regclass AND attname = 'full_name'`,
      );
      expect(column.rows[0]?.attnotnull).toBe(true);
      const defaults = await client.query(
        `SELECT 1 FROM pg_attrdef d JOIN pg_attribute a
           ON a.attrelid = d.adrelid AND a.attnum = d.adnum
         WHERE d.adrelid = 'pg_temp.users'::regclass AND a.attname = 'full_name'`,
      );
      expect(defaults.rowCount).toBe(0);
    } finally {
      await client.query('ROLLBACK');
      client.release();
    }
  });

  it('leaves app.users.full_name required, text and without default; inserting without it fails (AC-5)', async () => {
    const column = await db().query<{
      is_nullable: string;
      column_default: string | null;
      data_type: string;
    }>(
      `SELECT is_nullable, column_default, data_type FROM information_schema.columns
       WHERE table_schema = 'app' AND table_name = 'users' AND column_name = 'full_name'`,
    );
    expect(column.rows).toEqual([
      { is_nullable: 'NO', column_default: null, data_type: 'text' },
    ]);

    await expect(
      db().query(
        `INSERT INTO app.users (email, email_normalized, time_zone, created_at, updated_at)
         VALUES ('nofullname@test.archipelago.local', 'nofullname@test.archipelago.local', 'UTC', now(), now())`,
      ),
    ).rejects.toMatchObject({ code: '23502' });
  });
});
