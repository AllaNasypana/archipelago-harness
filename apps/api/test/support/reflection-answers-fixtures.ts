import { db, tableExists } from './identity-fixtures.js';

export interface AnswersRow {
  week_start: string;
  went_well: string;
  did_not_go_as_planned: string;
  will_change_next_week: string;
  version: number;
}

const TABLE = 'reflection_answers';

/** Inserts the answers row of one week. */
export async function insertAnswers(options: {
  workspaceId: string;
  weekStart: string;
  wentWell?: string;
}): Promise<void> {
  // Guarded only because TEST_FIRST of US-08-06-api runs before the migration creates the table.
  if (!(await tableExists(TABLE))) return;
  await db().query(
    'INSERT INTO app.reflection_answers ' +
      '(workspace_id, week_start, went_well, did_not_go_as_planned, will_change_next_week) ' +
      "VALUES ($1, $2::date, $3, '', '')",
    [options.workspaceId, options.weekStart, options.wentWell ?? 'Well'],
  );
}

/** The answers rows of one Workspace, ascending by week; `week_start` as `YYYY-MM-DD`. */
export async function answersRowsOf(
  workspaceId: string,
): Promise<AnswersRow[]> {
  // Guarded only because TEST_FIRST of US-08-06-api runs before the migration creates the table.
  if (!(await tableExists(TABLE))) return [];
  const result = await db().query<AnswersRow>(
    "SELECT to_char(week_start, 'YYYY-MM-DD') AS week_start, went_well, " +
      'did_not_go_as_planned, will_change_next_week, version ' +
      'FROM app.reflection_answers WHERE workspace_id = $1 ORDER BY week_start',
    [workspaceId],
  );
  return result.rows;
}
