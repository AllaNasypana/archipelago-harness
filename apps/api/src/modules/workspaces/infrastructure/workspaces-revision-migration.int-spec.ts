import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';

const MIGRATIONS = join(import.meta.dirname, '../../../../prisma/migrations');

/** Migration 1 is found by its name suffix: its timestamp is set at IMPLEMENTATION. */
function addRevisionSql(): string {
  const folders = readdirSync(MIGRATIONS).filter((name) =>
    name.endsWith('_add_workspaces_revision'),
  );
  expect(folders).toHaveLength(1);
  return readFileSync(join(MIGRATIONS, folders[0]!, 'migration.sql'), 'utf8');
}

describe('migration add_workspaces_revision (int, US-05-13-api)', () => {
  afterAll(closeIdentityDb);

  it('gives every existing workspaces row revision 0, on a temporary table (AC-5)', async () => {
    const sql = addRevisionSql();
    const client = await db().connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL search_path TO pg_temp');
      await client.query(
        'CREATE TEMP TABLE workspaces (id uuid, kind text) ON COMMIT DROP',
      );
      await client.query(
        `INSERT INTO workspaces VALUES (gen_random_uuid(), 'PERSONAL'), (gen_random_uuid(), 'PERSONAL')`,
      );

      await client.query(sql);

      const rows = await client.query<{ revision: string | null }>(
        'SELECT revision::text AS revision FROM workspaces',
      );
      expect(rows.rows.map((row) => row.revision)).toEqual(['0', '0']);
    } finally {
      await client.query('ROLLBACK');
      client.release();
    }
  });

  it('keeps app.workspaces.revision a bigint NOT NULL with default 0, so a raw insert gets 0 (AC-5)', async () => {
    const column = await db().query<{
      data_type: string;
      is_nullable: string;
      column_default: string | null;
    }>(
      `SELECT data_type, is_nullable, column_default FROM information_schema.columns
        WHERE table_schema = 'app' AND table_name = 'workspaces' AND column_name = 'revision'`,
    );
    expect(column.rows).toEqual([
      { data_type: 'bigint', is_nullable: 'NO', column_default: '0' },
    ]);

    const client = await db().connect();
    try {
      await client.query('BEGIN');
      const inserted = await client.query<{ revision: string }>(
        `INSERT INTO app.workspaces (kind) VALUES ('PERSONAL') RETURNING revision::text AS revision`,
      );
      expect(inserted.rows[0]!.revision).toBe('0');
    } finally {
      await client.query('ROLLBACK');
      client.release();
    }
  });
});
