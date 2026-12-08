import { db } from './identity-fixtures.js';

export interface WeekRow {
  week_start: string;
  finalized: boolean;
}

/** Inserts a week row; `finalized` sets `finalized_at` (only tests write it, D-04-10). */
export async function insertWeek(
  workspaceId: string,
  weekStart: string,
  finalized = false,
): Promise<void> {
  await db().query(
    `INSERT INTO app.weeks (workspace_id, week_start, finalized_at)
     VALUES ($1, $2::date, CASE WHEN $3::boolean THEN now() ELSE NULL END)`,
    [workspaceId, weekStart, finalized],
  );
}

export async function finalizeWeek(
  workspaceId: string,
  weekStart: string,
): Promise<void> {
  await db().query(
    `UPDATE app.weeks SET finalized_at = now()
      WHERE workspace_id = $1 AND week_start = $2::date`,
    [workspaceId, weekStart],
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
