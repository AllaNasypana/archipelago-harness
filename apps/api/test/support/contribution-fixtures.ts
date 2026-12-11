import { db, tableExists } from './identity-fixtures.js';

export interface ContributionRow {
  id: string;
  workspace_id: string;
  goal_id: string;
  /** `to_char(date, 'YYYY-MM-DD')`: never a JS Date (ADR-006). */
  date: string;
  duration_minutes: number;
  note: string | null;
  version: number;
  request_id: string;
}

/** The contributions of one Workspace; empty until the migration creates the table. */
export async function contributionRowsOf(
  workspaceId: string,
): Promise<ContributionRow[]> {
  if (!(await tableExists('contributions'))) return [];
  const result = await db().query<ContributionRow>(
    `SELECT id, workspace_id, goal_id, to_char(date, 'YYYY-MM-DD') AS date,
            duration_minutes, note, version, request_id::text AS request_id
       FROM app.contributions WHERE workspace_id = $1 ORDER BY created_at, id`,
    [workspaceId],
  );
  return result.rows;
}

export interface ContributionFullRow extends ContributionRow {
  created_at: Date;
  updated_at: Date;
}

/** Every column of the Contributions of one Workspace (timestamps included), for before/after comparisons. */
export async function contributionFullRowsOf(
  workspaceId: string,
): Promise<ContributionFullRow[]> {
  if (!(await tableExists('contributions'))) return [];
  const result = await db().query<ContributionFullRow>(
    `SELECT id, workspace_id, goal_id, to_char(date, 'YYYY-MM-DD') AS date,
            duration_minutes, note, version, request_id::text AS request_id,
            created_at, updated_at
       FROM app.contributions WHERE workspace_id = $1 ORDER BY created_at, id`,
    [workspaceId],
  );
  return result.rows;
}

/** Raw insert of one Contribution (a fresh `request_id`); answers the id. `date` is `YYYY-MM-DD`. */
export async function insertContribution(options: {
  workspaceId: string;
  goalId: string;
  date: string;
  durationMinutes?: number;
  note?: string | null;
  id?: string;
}): Promise<string> {
  const result = await db().query<{ id: string }>(
    `INSERT INTO app.contributions
       (id, workspace_id, goal_id, date, duration_minutes, note, request_id)
     VALUES (COALESCE($1::uuid, gen_random_uuid()), $2, $3, $4::date, $5, $6, gen_random_uuid())
     RETURNING id`,
    [
      options.id ?? null,
      options.workspaceId,
      options.goalId,
      options.date,
      options.durationMinutes ?? 30,
      options.note ?? null,
    ],
  );
  return result.rows[0]!.id;
}
