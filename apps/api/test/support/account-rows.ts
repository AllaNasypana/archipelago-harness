import type pg from 'pg';
import {
  moveAccountBack,
  type MoveResult,
} from '../../scripts/move-test-account-back.js';
import { insertContribution } from './contribution-fixtures.js';
import {
  insertGoal,
  insertGoalTransition,
  insertProgressEvent,
} from './goal-fixtures.js';
import { db, insertSession } from './identity-fixtures.js';
import { insertAnswers } from './reflection-answers-fixtures.js';
import { createUserWithWorkspace, insertProject } from './project-fixtures.js';
import { insertWeek } from './week-fixtures.js';
import { insertPlanVersion } from './weekly-plan-fixtures.js';

export type Rows = Record<string, Record<string, unknown>[]>;

/** The `app` base tables that have a `workspace_id` column, by name. */
export async function workspaceTables(
  client: pg.Pool | pg.ClientBase = db(),
): Promise<string[]> {
  const result = await client.query<{ table_name: string }>(
    `SELECT c.table_name FROM information_schema.columns c
       JOIN information_schema.tables t USING (table_schema, table_name)
      WHERE c.table_schema = 'app' AND c.column_name = 'workspace_id'
        AND t.table_type = 'BASE TABLE' ORDER BY c.table_name`,
  );
  return result.rows.map((row) => row.table_name);
}

/**
 * Every row of one account: each table with `workspace_id`, the Workspace, the user and its
 * sessions. `to_jsonb` keeps a date as `YYYY-MM-DD` text.
 */
export async function accountRowsOf(workspaceId: string): Promise<Rows> {
  const rows: Rows = {};
  const read = async (name: string, from: string, where: string) => {
    const result = await db().query<{ row: Record<string, unknown> }>(
      `SELECT to_jsonb(t) AS row FROM app.${from} t WHERE ${where} ORDER BY t.id`,
      [workspaceId],
    );
    rows[name] = result.rows.map((found) => found.row);
  };
  const members = 'SELECT user_id FROM app.memberships WHERE workspace_id = $1';
  for (const table of await workspaceTables())
    await read(table, table, 't.workspace_id = $1');
  await read('workspaces', 'workspaces', 't.id = $1');
  await read('users', 'users', `t.id IN (${members})`);
  await read('auth_sessions', 'auth_sessions', `t.user_id IN (${members})`);
  return rows;
}

/** `YYYY-MM-DD` plus `days` calendar days. */
export function shiftDate(date: string, days: number): string {
  return new Date(Date.parse(date) + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
}

/** Runs the move on a client of its own, which is destroyed afterwards. */
export async function moveBack(
  email: string,
  weeks: number,
  now: Date,
): Promise<MoveResult> {
  const client = await db().connect();
  try {
    return await moveAccountBack(client, email, weeks, now);
  } finally {
    client.release(true);
  }
}

export interface Account {
  id: string;
  email: string;
  workspaceId: string;
  projectId: string;
  goalId: string;
}

/** One week's rows: week, plan (two versions, a position), Contribution, two Events, answers. */
export async function addWeekData(
  account: Account,
  weekStart: string,
  options: { events?: boolean } = {},
): Promise<void> {
  const { workspaceId, goalId } = account;
  const at = (days: number) =>
    new Date(`${shiftDate(weekStart, days)}T09:00:00.000Z`);
  await insertWeek(workspaceId, weekStart);
  await insertAnswers({ workspaceId, weekStart });
  const plan = await db().query<{ id: string }>(
    `INSERT INTO app.weekly_plans (workspace_id, week_start) VALUES ($1, $2::date) RETURNING id`,
    [workspaceId, weekStart],
  );
  for (const number of [1, 2]) {
    await insertPlanVersion({
      workspaceId,
      weekStart,
      number,
      confirmedAt: at(number - 1),
      goals: [{ goalId, plannedAttention: 40 + number }],
    });
  }
  await db().query(
    `INSERT INTO app.weekly_plan_goal_positions (workspace_id, plan_id, goal_id, position)
     VALUES ($1, $2, $3, 1)`,
    [workspaceId, plan.rows[0]!.id, goalId],
  );
  await insertContribution({
    workspaceId,
    goalId,
    date: shiftDate(weekStart, 1),
  });
  if (options.events ?? true) {
    for (const [previousProgress, newProgress, day] of [
      [0, 10, 1],
      [10, 20, 2],
    ] as const) {
      await insertProgressEvent({
        workspaceId,
        goalId,
        previousProgress,
        newProgress,
        occurredAt: at(day),
      });
    }
  }
}

/**
 * An account made in `firstWeek` with a row at least of every moved table: an active and an
 * archived Project and Goal, a deadline, a transition, a second plan version, two Events, a
 * session. `cleanIdentity()` removes all of it.
 */
export async function seedFullAccount(options: {
  timeZone?: string;
  firstWeek: string;
  events?: boolean;
}): Promise<Account> {
  const user = await createUserWithWorkspace({ withTimeZone: false });
  const { workspaceId } = user;
  await db().query(
    `INSERT INTO app.workspace_time_zones (workspace_id, time_zone, effective_from_week)
     VALUES ($1, $2, $3::date)`,
    [workspaceId, options.timeZone ?? 'UTC', options.firstWeek],
  );
  const project = { workspaceId, priority: 1 };
  const projectId = await insertProject({
    ...project,
    name: 'Health',
    nameKey: 'health',
  });
  const archivedProjectId = await insertProject({
    ...project,
    name: 'Old',
    nameKey: 'old',
    archived: true,
  });
  const goalId = await insertGoal({
    workspaceId,
    projectId,
    name: 'Run',
    nameKey: 'run',
    priority: 2,
    progress: 20,
    deadline: '2027-06-30',
  });
  const archivedGoalId = await insertGoal({
    workspaceId,
    projectId: archivedProjectId,
    name: 'Swim',
    nameKey: 'swim',
    priority: 3,
    archived: true,
  });
  await insertGoalTransition({
    workspaceId,
    goalId: archivedGoalId,
    kind: 'archived',
    occurredAt: new Date(`${options.firstWeek}T10:00:00.000Z`),
  });
  await insertSession({ userId: user.id, generation: 0 });
  const account = {
    id: user.id,
    email: user.email,
    workspaceId,
    projectId,
    goalId,
  };
  await addWeekData(account, options.firstWeek, { events: options.events });
  return account;
}
