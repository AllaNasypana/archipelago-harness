import { db, tableExists } from './identity-fixtures.js';

/** Keeps the present name and state of these Goals and their Projects, as a finalization would. */
export async function insertKeptGoals(options: {
  workspaceId: string;
  weekStart: string;
  goalIds: string[];
}): Promise<void> {
  // Guarded only because TEST_FIRST of US-08-10-api runs before the migration creates the table.
  if (!(await tableExists('reflection_goals'))) return;
  await db().query(
    'INSERT INTO app.reflection_goals (workspace_id, week_start, goal_id, goal_name, ' +
      'goal_completed, goal_archived, project_id, project_name, project_archived) ' +
      "SELECT g.workspace_id, $2::date, g.id, g.name, g.status = 'completed', " +
      'g.archived_at IS NOT NULL, p.id, p.name, p.archived_at IS NOT NULL ' +
      'FROM app.goals g JOIN app.projects p ON p.id = g.project_id ' +
      'WHERE g.workspace_id = $1 AND g.id = ANY($3::uuid[])',
    [options.workspaceId, options.weekStart, options.goalIds],
  );
}
