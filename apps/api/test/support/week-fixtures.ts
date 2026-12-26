import { db } from './identity-fixtures.js';

export interface WeekRow {
  week_start: string;
  finalized: boolean;
}

/**
 * Inserts a week row; `finalized` sets `finalized_at`, to `finalizedAt` when given, else to the
 * database `now()`.
 */
export async function insertWeek(
  workspaceId: string,
  weekStart: string,
  finalized = false,
  finalizedAt?: Date,
): Promise<void> {
  await db().query(
    `INSERT INTO app.weeks (workspace_id, week_start, finalized_at)
     VALUES ($1, $2::date, CASE WHEN $3::boolean THEN COALESCE($4::timestamptz, now()) END)`,
    [workspaceId, weekStart, finalized, finalizedAt ?? null],
  );
}

/** Finalizes an existing week row at `finalizedAt` when given, else at the database `now()`. */
export async function finalizeWeek(
  workspaceId: string,
  weekStart: string,
  finalizedAt?: Date,
): Promise<void> {
  await db().query(
    `UPDATE app.weeks SET finalized_at = COALESCE($3::timestamptz, now())
      WHERE workspace_id = $1 AND week_start = $2::date`,
    [workspaceId, weekStart, finalizedAt ?? null],
  );
}

/** The week rows of one Workspace, ascending; `week_start` as `YYYY-MM-DD`. */
export async function weekRowsOf(workspaceId: string): Promise<WeekRow[]> {
  const result = await db().query<WeekRow>(
    `SELECT to_char(week_start, 'YYYY-MM-DD') AS week_start,
            finalized_at IS NOT NULL AS finalized
       FROM app.weeks WHERE workspace_id = $1 ORDER BY week_start`,
    [workspaceId],
  );
  return result.rows;
}

/** The week rows of one Workspace with their time of finalization, ascending. */
export async function weekTimesOf(
  workspaceId: string,
): Promise<{ week_start: string; finalized_at: Date | null }[]> {
  const result = await db().query<{
    week_start: string;
    finalized_at: Date | null;
  }>(
    `SELECT to_char(week_start, 'YYYY-MM-DD') AS week_start, finalized_at
       FROM app.weeks WHERE workspace_id = $1 ORDER BY week_start`,
    [workspaceId],
  );
  return result.rows;
}
