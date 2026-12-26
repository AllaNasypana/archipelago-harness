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
  time_zone: string;
  terms_accepted_at: Date | null;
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

/**
 * Resolved once. Guarded only because TEST_FIRST of US-01-03-api runs before the migration adds
 * `users.time_zone`; without it every suite that creates a user would fail on the missing column.
 */
let timeZoneColumn: Promise<boolean> | undefined;
const hasTimeZoneColumn = (): Promise<boolean> =>
  (timeZoneColumn ??= db()
    .query(
      `SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'app' AND table_name = 'users' AND column_name = 'time_zone'`,
    )
    .then((result) => result.rowCount === 1));

export async function createUser(options: {
  email?: string;
  fullName?: string;
  passwordHash?: string | null;
  verified?: boolean;
  timeZone?: string;
}): Promise<{ id: string; email: string }> {
  const email = options.email ?? uniqueTestEmail();
  const withTimeZone = await hasTimeZoneColumn();
  const result = await db().query<{ id: string }>(
    `INSERT INTO app.users (email, email_normalized, full_name, password_hash, email_verified_at, created_at, updated_at${withTimeZone ? ', time_zone' : ''})
     VALUES ($1, $2, $3, $4, $5, now(), now()${withTimeZone ? ', $6' : ''}) RETURNING id`,
    [
      email,
      email.trim().toLowerCase(),
      options.fullName ?? 'Test User',
      options.passwordHash ?? null,
      options.verified === false ? null : new Date('2026-01-01T00:00:00.000Z'),
      ...(withTimeZone ? [options.timeZone ?? 'UTC'] : []),
    ],
  );
  const id = result.rows[0]!.id;
  createdUserIds.add(id);
  return { id, email };
}

/** Registers a user that `/register` created, so `cleanIdentity()` removes it and its rows. */
export function trackUser(id: string): void {
  createdUserIds.add(id);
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

export interface VerificationTokenRow {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: Date;
  consumed_at: Date | null;
  invalidated_at: Date | null;
  created_at: Date;
}

export async function insertVerificationToken(options: {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  consumedAt?: Date | null;
  invalidatedAt?: Date | null;
}): Promise<string> {
  const result = await db().query<{ id: string }>(
    `INSERT INTO app.email_verification_tokens
       (user_id, token_hash, expires_at, consumed_at, invalidated_at)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [
      options.userId,
      options.tokenHash,
      options.expiresAt,
      options.consumedAt ?? null,
      options.invalidatedAt ?? null,
    ],
  );
  return result.rows[0]!.id;
}

export async function verificationTokenRows(
  userId: string,
): Promise<VerificationTokenRow[]> {
  const result = await db().query<VerificationTokenRow>(
    'SELECT * FROM app.email_verification_tokens WHERE user_id = $1 ORDER BY created_at, id',
    [userId],
  );
  return result.rows;
}

/** Raw SQL: the column exists only after US-01-14-api IMPLEMENTATION, and `createUser` stays unchanged. */
export async function setVerificationEmailRequestedAt(
  userId: string,
  at: Date | null,
): Promise<void> {
  await db().query(
    'UPDATE app.users SET verification_email_requested_at = $2 WHERE id = $1',
    [userId, at],
  );
}

export async function verificationEmailRequestedAt(
  userId: string,
): Promise<Date | null> {
  const result = await db().query<{ at: Date | null }>(
    'SELECT verification_email_requested_at AS at FROM app.users WHERE id = $1',
    [userId],
  );
  return result.rows[0]!.at;
}

export interface VerificationEventRow {
  id: string;
  type: string;
  ids: Record<string, string>;
  locale: string;
  status: string;
}

/** The `identity.verification_email_requested` events of one user. */
export async function verificationEventRows(
  userId: string,
): Promise<VerificationEventRow[]> {
  const result = await db().query<VerificationEventRow>(
    `SELECT id, type, ids, locale, status FROM app.outbox_events
      WHERE type = 'identity.verification_email_requested' AND ids->>'userId' = $1
      ORDER BY created_at, id`,
    [userId],
  );
  return result.rows;
}

export interface PasswordResetTokenRow {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: Date;
  consumed_at: Date | null;
  invalidated_at: Date | null;
  created_at: Date;
}

export async function insertPasswordResetToken(options: {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  consumedAt?: Date | null;
  invalidatedAt?: Date | null;
}): Promise<string> {
  const result = await db().query<{ id: string }>(
    `INSERT INTO app.password_reset_tokens
       (user_id, token_hash, expires_at, consumed_at, invalidated_at)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [
      options.userId,
      options.tokenHash,
      options.expiresAt,
      options.consumedAt ?? null,
      options.invalidatedAt ?? null,
    ],
  );
  return result.rows[0]!.id;
}

export async function passwordResetTokenRows(
  userId: string,
): Promise<PasswordResetTokenRow[]> {
  const result = await db().query<PasswordResetTokenRow>(
    'SELECT * FROM app.password_reset_tokens WHERE user_id = $1 ORDER BY created_at, id',
    [userId],
  );
  return result.rows;
}

/** The `identity.password_reset_requested` events of one user. */
export async function passwordResetEventRows(
  userId: string,
): Promise<VerificationEventRow[]> {
  const result = await db().query<VerificationEventRow>(
    `SELECT id, type, ids, locale, status FROM app.outbox_events
      WHERE type = 'identity.password_reset_requested' AND ids->>'userId' = $1
      ORDER BY created_at, id`,
    [userId],
  );
  return result.rows;
}

/** All `identity.password_reset_requested` events, to compare counts for an unknown email. */
export async function passwordResetEventCount(): Promise<number> {
  const result = await db().query<{ n: string }>(
    `SELECT count(*) AS n FROM app.outbox_events WHERE type = 'identity.password_reset_requested'`,
  );
  return Number(result.rows[0]!.n);
}

export interface ExternalIdentityRow {
  id: string;
  user_id: string;
  provider: string;
  subject: string;
  email_at_link: string;
  linked_at: Date;
}

/** Raw SQL: the table exists only after US-01-16-api IMPLEMENTATION. */
export async function insertExternalIdentity(options: {
  userId: string;
  subject: string;
  provider?: 'GOOGLE';
  emailAtLink?: string;
  linkedAt?: Date;
}): Promise<string> {
  const result = await db().query<{ id: string }>(
    `INSERT INTO app.external_identities (user_id, provider, subject, email_at_link, linked_at)
     VALUES ($1, $2::app.identity_provider, $3, $4, $5) RETURNING id`,
    [
      options.userId,
      options.provider ?? 'GOOGLE',
      options.subject,
      options.emailAtLink ?? uniqueTestEmail(),
      options.linkedAt ?? new Date('2026-01-01T00:00:00.000Z'),
    ],
  );
  return result.rows[0]!.id;
}

export async function externalIdentitiesOf(
  userId: string,
): Promise<ExternalIdentityRow[]> {
  const result = await db().query<ExternalIdentityRow>(
    'SELECT * FROM app.external_identities WHERE user_id = $1 ORDER BY linked_at, id',
    [userId],
  );
  return result.rows;
}

export async function revokeSession(id: string, at: Date): Promise<void> {
  await db().query(
    'UPDATE app.auth_sessions SET revoked_at = $2 WHERE id = $1',
    [id, at],
  );
}

/**
 * Deletes only what this test file created, children first (FKs are RESTRICT): registration
 * outbox events, sessions, memberships, their workspaces, then users. The membership and
 * workspace deletes are guarded because TEST_FIRST of US-01-03-api runs before the migration
 * creates the tables; IMPLEMENTATION leaves them.
 */
export async function cleanIdentity(): Promise<void> {
  await clearThrottleCounters();
  const ids = [...createdUserIds];
  createdUserIds.clear();
  if (ids.length === 0) return;
  await db().query(
    `DELETE FROM app.outbox_events
      WHERE type IN ('identity.user_registered', 'identity.verification_email_requested', 'identity.password_reset_requested')
        AND ids->>'userId' = ANY($1::text[])`,
    [ids],
  );
  await db().query(
    'DELETE FROM app.auth_sessions WHERE user_id = ANY($1::uuid[])',
    [ids],
  );
  // Guarded only because TEST_FIRST of US-01-16-api runs before the migration creates the table.
  if (await tableExists('external_identities')) {
    await db().query(
      'DELETE FROM app.external_identities WHERE user_id = ANY($1::uuid[])',
      [ids],
    );
  }
  // Guarded only because TEST_FIRST of US-01-06-api runs before the migration creates the table.
  if (await tableExists('email_verification_tokens')) {
    await db().query(
      'DELETE FROM app.email_verification_tokens WHERE user_id = ANY($1::uuid[])',
      [ids],
    );
  }
  // Guarded only because TEST_FIRST of US-01-09-api runs before the migration creates the table.
  if (await tableExists('password_reset_tokens')) {
    await db().query(
      'DELETE FROM app.password_reset_tokens WHERE user_id = ANY($1::uuid[])',
      [ids],
    );
  }
  if (await tableExists('memberships')) {
    const memberships = await db().query<{ workspace_id: string }>(
      'DELETE FROM app.memberships WHERE user_id = ANY($1::uuid[]) RETURNING workspace_id',
      [ids],
    );
    const workspaceIds = memberships.rows.map((row) => row.workspace_id);
    if (workspaceIds.length > 0) {
      // Guarded only because TEST_FIRST of US-08-06-api runs before the migration creates it.
      if (await tableExists('reflection_answers')) {
        await db().query(
          'DELETE FROM app.reflection_answers WHERE workspace_id = ANY($1::uuid[])',
          [workspaceIds],
        );
      }
      // Guarded only because TEST_FIRST of US-08-10-api runs before the migration creates it.
      // Kept values reference Goals and Workspaces with RESTRICT, so they go before both.
      if (await tableExists('reflection_goals')) {
        await db().query(
          'DELETE FROM app.reflection_goals WHERE workspace_id = ANY($1::uuid[])',
          [workspaceIds],
        );
      }
      // Guarded only because TEST_FIRST of US-04-01-api runs before the migration creates the table.
      if (await tableExists('weeks')) {
        await db().query(
          'DELETE FROM app.weeks WHERE workspace_id = ANY($1::uuid[])',
          [workspaceIds],
        );
      }
      // Guarded only because TEST_FIRST of US-03-11-api runs before the migration creates the table.
      // The history rows reference the Workspace with RESTRICT, so they go first.
      if (await tableExists('workspace_time_zones')) {
        await db().query(
          'DELETE FROM app.workspace_time_zones WHERE workspace_id = ANY($1::uuid[])',
          [workspaceIds],
        );
      }
      // Guarded only because TEST_FIRST of US-06-02-api runs before the migration creates them.
      // Plans reference Goals and Workspaces with RESTRICT, so they go first, children first.
      for (const table of [
        'weekly_plan_goal_positions',
        'weekly_plan_version_goals',
        'weekly_plan_versions',
        'weekly_plans',
      ]) {
        if (await tableExists(table)) {
          await db().query(
            `DELETE FROM app.${table} WHERE workspace_id = ANY($1::uuid[])`,
            [workspaceIds],
          );
        }
      }
      // Guarded only because TEST_FIRST of US-03-01-api runs before the migration creates the table.
      // History first, then Goals: their FKs to goals, projects and workspaces are RESTRICT.
      // Guarded only because TEST_FIRST of US-04-04-api runs before the migration creates the table.
      // Contributions reference Goals and Workspaces with RESTRICT, so they go first.
      if (await tableExists('contributions')) {
        await db().query(
          'DELETE FROM app.contributions WHERE workspace_id = ANY($1::uuid[])',
          [workspaceIds],
        );
      }
      // Guarded only because TEST_FIRST of US-05-02-api runs before the migration creates it.
      // Progress Events reference Goals and Workspaces with RESTRICT, so they go first.
      if (await tableExists('goal_progress_events')) {
        await deleteProgressEventsOf(workspaceIds);
      }
      // Guarded only because TEST_FIRST of US-03-07-api runs before the migration creates the table.
      if (await tableExists('goal_transitions')) {
        await db().query(
          'DELETE FROM app.goal_transitions WHERE workspace_id = ANY($1::uuid[])',
          [workspaceIds],
        );
      }
      if (await tableExists('goals')) {
        await db().query(
          'DELETE FROM app.goals WHERE workspace_id = ANY($1::uuid[])',
          [workspaceIds],
        );
      }
      // Guarded only because TEST_FIRST of US-02-01-api runs before the migration creates the table.
      if (await tableExists('projects')) {
        await db().query(
          'DELETE FROM app.projects WHERE workspace_id = ANY($1::uuid[])',
          [workspaceIds],
        );
      }
      await db().query(
        'DELETE FROM app.workspaces WHERE id = ANY($1::uuid[])',
        [workspaceIds],
      );
    }
  }
  await db().query('DELETE FROM app.users WHERE id = ANY($1::uuid[])', [ids]);
}

const ROW_TRIGGER = 'goal_progress_events_refuse_row_change';

/**
 * The only way past the row trigger of `app.goal_progress_events` (US-05-08-api, D-05-09): it is
 * off inside one transaction on one client, so no other session sees it off. Touches no trigger
 * when there is nothing to delete; `lock_timeout` makes a stuck lock fail instead of hang.
 */
export async function deleteProgressEventsOf(
  workspaceIds: string[],
): Promise<void> {
  if (workspaceIds.length === 0) return;
  const client = await db().connect();
  let rollbackError: Error | undefined;
  try {
    await client.query('BEGIN');
    // The revision trigger is deferred; pending events would block the ALTER TABLE below (D-05-20).
    await client.query('SET CONSTRAINTS ALL IMMEDIATE');
    await client.query("SET LOCAL lock_timeout = '1s'");
    const found = await client.query<{ found: boolean }>(
      `SELECT EXISTS (SELECT 1 FROM app.goal_progress_events
                      WHERE workspace_id = ANY($1::uuid[])) AS found`,
      [workspaceIds],
    );
    if (!found.rows[0]!.found) {
      await client.query('COMMIT');
      return;
    }
    // Guarded only because TEST_FIRST of US-05-08-api runs before the migration creates it.
    const trigger = await client.query(
      `SELECT 1 FROM pg_trigger
       WHERE tgrelid = 'app.goal_progress_events'::regclass AND tgname = $1`,
      [ROW_TRIGGER],
    );
    const guarded = trigger.rowCount === 1;
    if (guarded) {
      await client.query(
        `ALTER TABLE app.goal_progress_events DISABLE TRIGGER ${ROW_TRIGGER}`,
      );
    }
    await client.query(
      'DELETE FROM app.goal_progress_events WHERE workspace_id = ANY($1::uuid[])',
      [workspaceIds],
    );
    if (guarded) {
      await client.query(
        `ALTER TABLE app.goal_progress_events ENABLE TRIGGER ${ROW_TRIGGER}`,
      );
    }
    await client.query('COMMIT');
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (failure) {
      rollbackError = failure as Error;
    }
    throw error;
  } finally {
    client.release(rollbackError);
  }
}

export async function tableExists(table: string): Promise<boolean> {
  const result = await db().query<{ exists: boolean }>(
    `SELECT to_regclass($1) IS NOT NULL AS exists`,
    [`app.${table}`],
  );
  return result.rows[0]!.exists;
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
