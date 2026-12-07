import { createUser, db, tableExists } from './identity-fixtures.js';

export interface ProjectRow {
  id: string;
  workspace_id: string;
  name: string;
  name_key: string;
  description: string | null;
  priority: number;
  version: number;
  archived_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * A user with a PERSONAL Workspace and OWNER membership, written by raw SQL. `cleanIdentity()`
 * removes both (and the Workspace's projects) because the user is tracked. By default the
 * Workspace owns one timezone entry (`UTC` since Monday 2000-01-03), so "today" can be read
 * (ADR-014); `withTimeZone: false` leaves it without one.
 */
export async function createUserWithWorkspace(
  options: { withTimeZone?: boolean } = {},
): Promise<{
  id: string;
  email: string;
  workspaceId: string;
}> {
  const user = await createUser({ passwordHash: 'fake$pw' });
  const workspace = await db().query<{ id: string }>(
    `INSERT INTO app.workspaces (kind) VALUES ('PERSONAL') RETURNING id`,
  );
  const workspaceId = workspace.rows[0]!.id;
  await db().query(
    `INSERT INTO app.memberships (workspace_id, user_id, role) VALUES ($1, $2, 'OWNER')`,
    [workspaceId, user.id],
  );
  if (options.withTimeZone ?? true) {
    await db().query(
      `INSERT INTO app.workspace_time_zones (workspace_id, time_zone, effective_from_week)
       VALUES ($1, 'UTC', '2000-01-03')`,
      [workspaceId],
    );
  }
  return { ...user, workspaceId };
}

export async function workspaceIdOf(userId: string): Promise<string | null> {
  const result = await db().query<{ workspace_id: string }>(
    'SELECT workspace_id FROM app.memberships WHERE user_id = $1',
    [userId],
  );
  return result.rows[0]?.workspace_id ?? null;
}

/** The projects of one Workspace; empty until the migration creates the table. */
export async function projectRowsOf(
  workspaceId: string,
): Promise<ProjectRow[]> {
  if (!(await tableExists('projects'))) return [];
  const result = await db().query<ProjectRow>(
    'SELECT * FROM app.projects WHERE workspace_id = $1 ORDER BY created_at, id',
    [workspaceId],
  );
  return result.rows;
}

/** Raw insert that bypasses the application code, to probe the table's own constraints. */
export async function insertProjectRaw(options: {
  workspaceId: string;
  name: string;
  nameKey: string;
  priority: number;
}): Promise<void> {
  await db().query(
    `INSERT INTO app.projects (workspace_id, name, name_key, priority) VALUES ($1, $2, $3, $4)`,
    [options.workspaceId, options.name, options.nameKey, options.priority],
  );
}

/** Raw insert with an explicit `id` and `archived_at`; answers the id. Fixtures set `nameKey` themselves (ADR-015 keys of ADR-018 names collide). */
export async function insertProject(options: {
  workspaceId: string;
  name: string;
  nameKey: string;
  priority: number;
  id?: string;
  archived?: boolean;
  description?: string | null;
}): Promise<string> {
  const result = await db().query<{ id: string }>(
    `INSERT INTO app.projects (id, workspace_id, name, name_key, description, priority, archived_at)
     VALUES (COALESCE($1::uuid, gen_random_uuid()), $2, $3, $4, $5, $6, CASE WHEN $7 THEN now() END)
     RETURNING id`,
    [
      options.id ?? null,
      options.workspaceId,
      options.name,
      options.nameKey,
      options.description ?? null,
      options.priority,
      options.archived ?? false,
    ],
  );
  return result.rows[0]!.id;
}

/** One Project row by ID (raw `SELECT *`), to assert it stayed untouched; `null` when absent. */
export async function projectRowOf(id: string): Promise<ProjectRow | null> {
  const result = await db().query<ProjectRow>(
    'SELECT * FROM app.projects WHERE id = $1',
    [id],
  );
  return result.rows[0] ?? null;
}
