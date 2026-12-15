import { insertGoal } from './goal-fixtures.js';
import { db, tableExists } from './identity-fixtures.js';
import { insertProject } from './project-fixtures.js';

export interface PlanRows {
  plans: { week_start: string; version: number }[];
  versions: { week_start: string; number: number; confirmed_at: string }[];
  versionGoals: {
    week_start: string;
    number: number;
    goal_id: string;
    planned_attention: number;
  }[];
  positions: { week_start: string; goal_id: string; position: number }[];
}

const EMPTY: PlanRows = {
  plans: [],
  versions: [],
  versionGoals: [],
  positions: [],
};

/**
 * Every row of the four plan tables of one Workspace, for "nothing stored" and "rows unchanged"
 * checks: `week_start` as `YYYY-MM-DD` and `confirmed_at` as ISO text (never a JS Date, ADR-006),
 * ordered. Empty until the migration creates the tables.
 */
export async function planRowsOf(workspaceId: string): Promise<PlanRows> {
  if (!(await tableExists('weekly_plans'))) return EMPTY;
  const [plans, versions, versionGoals, positions] = await Promise.all([
    db().query(
      `SELECT to_char(week_start, 'YYYY-MM-DD') AS week_start, version
         FROM app.weekly_plans WHERE workspace_id = $1 ORDER BY week_start`,
      [workspaceId],
    ),
    db().query(
      `SELECT to_char(p.week_start, 'YYYY-MM-DD') AS week_start, v.number,
              to_char(v.confirmed_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS confirmed_at
         FROM app.weekly_plan_versions v JOIN app.weekly_plans p ON p.id = v.plan_id
        WHERE v.workspace_id = $1 ORDER BY p.week_start, v.number`,
      [workspaceId],
    ),
    db().query(
      `SELECT to_char(p.week_start, 'YYYY-MM-DD') AS week_start, v.number, g.goal_id,
              g.planned_attention
         FROM app.weekly_plan_version_goals g
         JOIN app.weekly_plan_versions v ON v.id = g.version_id
         JOIN app.weekly_plans p ON p.id = v.plan_id
        WHERE g.workspace_id = $1 ORDER BY p.week_start, v.number, g.goal_id`,
      [workspaceId],
    ),
    db().query(
      `SELECT to_char(p.week_start, 'YYYY-MM-DD') AS week_start, o.goal_id, o.position
         FROM app.weekly_plan_goal_positions o JOIN app.weekly_plans p ON p.id = o.plan_id
        WHERE o.workspace_id = $1 ORDER BY p.week_start, o.position`,
      [workspaceId],
    ),
  ]);
  return {
    plans: plans.rows,
    versions: versions.rows,
    versionGoals: versionGoals.rows,
    positions: positions.rows,
  };
}

/**
 * A Project and `count` Goals of the Workspace; the IDs come back sorted ascending (`a < b < c`),
 * so a test sends them in another order without relying on insert timing. `options` apply to
 * every Goal and to the Project.
 */
export async function seedGoals(
  workspaceId: string,
  count: number,
  options: {
    projectArchived?: boolean;
    goalArchived?: boolean;
    goalStatus?: 'active' | 'completed';
  } = {},
): Promise<{ projectId: string; goalIds: string[] }> {
  const projectId = await insertProject({
    workspaceId,
    name: 'Health',
    nameKey: 'health',
    priority: 1,
    archived: options.projectArchived,
  });
  const goalIds: string[] = [];
  for (let i = 1; i <= count; i += 1) {
    goalIds.push(
      await insertGoal({
        workspaceId,
        projectId,
        name: `Goal ${i}`,
        nameKey: `goal ${i}`,
        priority: 2,
        archived: options.goalArchived,
        status: options.goalStatus,
      }),
    );
  }
  return { projectId, goalIds: goalIds.sort() };
}
