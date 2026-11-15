import { randomUUID } from 'node:crypto';
import pg from 'pg';

export const TEST_EMAIL_DOMAIN = 'test.archipelago.local';

// Observer and fixture writer on the test database, independent of the code under test.
let pool: pg.Pool | undefined;
export const db = (): pg.Pool =>
  (pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL }));

const createdUserIds = new Set<string>();

export interface UserRow {
  id: string;
  email: string;
  email_normalized: string;
  full_name: string;
  password_hash: string | null;
  email_verified_at: Date | null;
  session_generation: number;
}

export interface SessionRow {
  id: string;
  user_id: string;
  generation: number;
  refresh_token_hash: string;
  created_at: Date;
  absolute_expires_at: Date;
  last_activity_at: Date;
  revoked_at: Date | null;
}

export function uniqueTestEmail(): string {
  return `u-${randomUUID()}@${TEST_EMAIL_DOMAIN}`;
}

export async function createUser(options: {
  email?: string;
  fullName?: string;
  passwordHash?: string | null;
  verified?: boolean;
}): Promise<{ id: string; email: string }> {
  const email = options.email ?? uniqueTestEmail();
  const result = await db().query<{ id: string }>(
    `INSERT INTO app.users (email, email_normalized, full_name, password_hash, email_verified_at, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, now(), now()) RETURNING id`,
    [
      email,
      email.trim().toLowerCase(),
      options.fullName ?? 'Test User',
      options.passwordHash ?? null,
      options.verified === false ? null : new Date('2026-01-01T00:00:00.000Z'),
    ],
  );
  const id = result.rows[0]!.id;
  createdUserIds.add(id);
  return { id, email };
}

export async function userRow(id: string): Promise<UserRow> {
  const result = await db().query<UserRow>(
    'SELECT * FROM app.users WHERE id = $1',
    [id],
  );
  return result.rows[0]!;
}

export async function sessionRows(userId: string): Promise<SessionRow[]> {
  const result = await db().query<SessionRow>(
    'SELECT * FROM app.auth_sessions WHERE user_id = $1 ORDER BY created_at, id',
    [userId],
  );
  return result.rows;
}

export async function setPasswordHash(
  userId: string,
  hash: string | null,
): Promise<void> {
  await db().query('UPDATE app.users SET password_hash = $2 WHERE id = $1', [
    userId,
    hash,
  ]);
}

export async function setSessionGeneration(
  userId: string,
  generation: number,
): Promise<void> {
  await db().query(
    'UPDATE app.users SET session_generation = $2 WHERE id = $1',
    [userId, generation],
  );
}

export async function insertSession(options: {
  userId: string;
  generation: number;
  refreshTokenHash?: string;
  revokedAt?: Date | null;
  createdAt?: Date;
  absoluteExpiresAt?: Date;
  lastActivityAt?: Date;
}): Promise<string> {
  const base = options.createdAt ?? new Date('2026-01-01T00:00:00.000Z');
  const result = await db().query<{ id: string }>(
    `INSERT INTO app.auth_sessions
       (user_id, generation, refresh_token_hash, created_at, absolute_expires_at, last_activity_at, revoked_at)
     VALUES ($1, $2, $3, $4, $5, $7, $6) RETURNING id`,
    [
      options.userId,
      options.generation,
      options.refreshTokenHash ?? randomUUID().replaceAll('-', '').repeat(2),
      base,
      options.absoluteExpiresAt ?? new Date(base.getTime() + 30 * 86_400_000),
      options.revokedAt ?? null,
      options.lastActivityAt ?? base,
    ],
  );
  return result.rows[0]!.id;
}

export async function revokeSession(id: string, at: Date): Promise<void> {
  await db().query(
    'UPDATE app.auth_sessions SET revoked_at = $2 WHERE id = $1',
    [id, at],
  );
}

/** Deletes only what this test file created: sessions first (FK RESTRICT), then users. */
export async function cleanIdentity(): Promise<void> {
  await clearThrottleCounters();
  const ids = [...createdUserIds];
  createdUserIds.clear();
  if (ids.length === 0) return;
  await db().query(
    'DELETE FROM app.auth_sessions WHERE user_id = ANY($1::uuid[])',
    [ids],
  );
  await db().query('DELETE FROM app.users WHERE id = ANY($1::uuid[])', [ids]);
}

export async function closeIdentityDb(): Promise<void> {
  await pool?.end();
  pool = undefined;
}

/** Counters are shared by every header-less request, so they are cleared whole (files run serially). */
export async function clearThrottleCounters(): Promise<void> {
  // Guarded only because TEST_FIRST runs before the migration exists; IMPLEMENTATION leaves it.
  await db().query(
    `DO $$ BEGIN
       IF to_regclass('app.throttle_counters') IS NOT NULL THEN
         DELETE FROM app.throttle_counters;
       END IF;
     END $$`,
  );
}
