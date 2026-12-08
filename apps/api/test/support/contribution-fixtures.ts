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
