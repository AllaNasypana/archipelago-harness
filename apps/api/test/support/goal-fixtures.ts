import { db, tableExists } from './identity-fixtures.js';

export interface GoalRow {
  id: string;
  workspace_id: string;
  project_id: string;
  name: string;
  name_key: string;
  description: string | null;
  priority: number;
  status: string;
  archived_at: Date | null;
  /** Only once the US-06-22-api migration ran (C1). */
  archived_with_project: boolean;
  progress: number;
  /** `to_char(deadline, 'YYYY-MM-DD')`: never a JS Date (ADR-006). */
  deadline: string | null;
  version: number;
  created_at: Date;
  updated_at: Date;
}

/** True once the US-06-22-api migration added `goals.archived_with_project`. */
export async function archivedWithProjectColumnExists(): Promise<boolean> {
  const result = await db().query(
    `SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'app' AND table_name = 'goals' AND column_name = 'archived_with_project'`,
  );
  return (result.rowCount ?? 0) === 1;
}

/** The goals of one Project; empty until the migration creates the table. */
export async function goalRowsOf(projectId: string): Promise<GoalRow[]> {
  if (!(await tableExists('goals'))) return [];
  const result = await db().query<GoalRow>(
    `SELECT *, to_char(deadline, 'YYYY-MM-DD') AS deadline
     FROM app.goals WHERE project_id = $1 ORDER BY created_at, id`,
    [projectId],
  );
  return result.rows;
}

export interface GoalTransitionRow {
  kind: string;
  occurred_at: Date;
  workspace_id: string;
}

/** The lifecycle history of one Goal, oldest first; empty until the migration creates the table. */
export async function goalTransitionsOf(
  goalId: string,
): Promise<GoalTransitionRow[]> {
  if (!(await tableExists('goal_transitions'))) return [];
  const result = await db().query<GoalTransitionRow>(
    `SELECT kind::text AS kind, occurred_at, workspace_id
     FROM app.goal_transitions WHERE goal_id = $1 ORDER BY occurred_at, created_at`,
    [goalId],
  );
  return result.rows;
}

/** Raw insert (also an archived Goal); answers the id. Fixtures set `nameKey` themselves. */
export async function insertGoal(options: {
  workspaceId: string;
  projectId: string;
  name: string;
  nameKey: string;
  priority: number;
  archived?: boolean;
  /** Archived at this instant (default: now); needs the US-06-22-api column when set. */
  archivedAt?: Date;
  /** Sets `archived_with_project`: needs `archived` or `archivedAt` and the US-06-22-api column. */
  archivedWithProject?: boolean;
  progress?: number;
  status?: 'active' | 'completed';
  description?: string | null;
  /** `YYYY-MM-DD`. */
  deadline?: string | null;
  /** Sets `created_at` (default: now). */
  createdAt?: Date;
}): Promise<string> {
  const mark = options.archivedWithProject !== undefined;
  const result = await db().query<{ id: string }>(
    `INSERT INTO app.goals (workspace_id, project_id, name, name_key, priority, archived_at,
       progress, status, description, deadline, created_at${mark ? ', archived_with_project' : ''})
     VALUES ($1, $2, $3, $4, $5,
       COALESCE($12::timestamptz, CASE WHEN $6 THEN now() END),
       $7, $8::app.goal_status, $9, $10::date, COALESCE($11::timestamptz, now())${mark ? ', $13::boolean' : ''})
     RETURNING id`,
    [
      options.workspaceId,
      options.projectId,
      options.name,
      options.nameKey,
      options.priority,
      options.archived ?? false,
      options.progress ?? 0,
      options.status ?? 'active',
      options.description ?? null,
      options.deadline ?? null,
      options.createdAt ?? null,
      options.archivedAt ?? null,
      ...(mark ? [options.archivedWithProject] : []),
    ],
  );
  return result.rows[0]!.id;
}

/** Raw history row at an explicit instant; rows written one after another keep their write order. */
export async function insertGoalTransition(options: {
  goalId: string;
  workspaceId: string;
  kind: 'completed' | 'reopened' | 'archived' | 'restored';
  occurredAt: Date;
}): Promise<void> {
  await db().query(
    `INSERT INTO app.goal_transitions (workspace_id, goal_id, kind, occurred_at)
     VALUES ($1, $2, $3::app.goal_transition_kind, $4)`,
    [options.workspaceId, options.goalId, options.kind, options.occurredAt],
  );
}

export interface ProgressEventRow {
  previous_progress: number;
  new_progress: number;
  note: string | null;
  occurred_at: Date;
  workspace_id: string;
}

/** The Progress Events of one Goal, oldest first; a plain query, so a missing table fails. */
export async function progressEventsOf(
  goalId: string,
): Promise<ProgressEventRow[]> {
  const result = await db().query<ProgressEventRow>(
    `SELECT previous_progress, new_progress, note, occurred_at, workspace_id
     FROM app.goal_progress_events WHERE goal_id = $1 ORDER BY occurred_at, id`,
    [goalId],
  );
  return result.rows;
}

/** Raw Progress Event insert; an explicit `id` lets a tie test fix the order. Answers the ID. */
export async function insertProgressEvent(options: {
  workspaceId: string;
  goalId: string;
  previousProgress: number;
  newProgress: number;
  note?: string | null;
  occurredAt: Date;
  id?: string;
}): Promise<string> {
  const result = await db().query<{ id: string }>(
    `INSERT INTO app.goal_progress_events
       (id, workspace_id, goal_id, previous_progress, new_progress, note, occurred_at)
     VALUES (COALESCE($1::uuid, uuidv7()), $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [
      options.id ?? null,
      options.workspaceId,
      options.goalId,
      options.previousProgress,
      options.newProgress,
      options.note ?? null,
      options.occurredAt,
    ],
  );
  return result.rows[0]!.id;
}

export interface ProgressEventFullRow {
  id: string;
  workspace_id: string;
  goal_id: string;
  previous_progress: number;
  new_progress: number;
  note: string | null;
  occurred_at: Date;
}

/** Every column of the Progress Events of one Workspace, for before/after comparisons. */
export async function progressEventFullRowsOf(
  workspaceId: string,
): Promise<ProgressEventFullRow[]> {
  const result = await db().query<ProgressEventFullRow>(
    `SELECT id, workspace_id, goal_id, previous_progress, new_progress, note, occurred_at
       FROM app.goal_progress_events WHERE workspace_id = $1 ORDER BY occurred_at, id`,
    [workspaceId],
  );
  return result.rows;
}
