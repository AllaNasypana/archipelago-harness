import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../infrastructure/database/generated/prisma/client.js';
import {
  priorityFromColumn,
  priorityToColumn,
  type Priority,
} from '../../../common/priority.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  GoalRepository,
  type GoalLockView,
  type GoalView,
  type NewGoal,
  type NewProgressEvent,
  type ProgressEventRow,
  type UpdateGoalFields,
  type ProjectGoalCount,
} from '../application/goal-repository.js';
import type { GoalCursor } from '../application/goal-cursor.js';
import { GoalNameTakenError } from '../domain/errors.js';
import type { GoalStatus } from '../domain/goal-filters.js';
import type {
  GoalTransitionKind,
  Transition,
} from '../domain/goal-activity.js';

/** A raw query reports a unique violation as `P2010`; the index is in `meta.driverAdapterError.cause`. */
function isGoalNameConflict(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  if (error.code !== 'P2010') return false;
  const cause = (
    error.meta as
      | {
          driverAdapterError?: {
            cause?: { kind?: unknown; constraint?: { index?: unknown } };
          };
        }
      | undefined
  )?.driverAdapterError?.cause;
  return (
    cause?.kind === 'UniqueConstraintViolation' &&
    cause.constraint?.index === 'goals_project_id_name_key_key'
  );
}

interface GoalRow {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  priority: number;
  status: GoalView['status'];
  archived: boolean;
  archived_with_project: boolean;
  progress: number;
  deadline: string | null;
  version: number;
  created_at: Date;
}

function toGoalView(row: GoalRow): GoalView {
  return {
    id: row.id,
    projectId: row.project_id,
    name: row.name,
    description: row.description,
    priority: priorityFromColumn(Number(row.priority)),
    status: row.status,
    archived: row.archived,
    archivedWithProject: row.archived_with_project,
    progress: Number(row.progress),
    deadline: row.deadline,
    version: Number(row.version),
    createdAt: row.created_at,
  };
}

const goalColumns = Prisma.sql`id::text AS id, workspace_id::text AS workspace_id,
  project_id::text AS project_id, name, description, priority, status::text AS status,
  archived_at IS NOT NULL AS archived, archived_with_project, progress, to_char(deadline, 'YYYY-MM-DD') AS deadline,
  version, created_at`;

/** ADR-013 keyset after (priority, name, id), ADR-018 `uk-x-icu` on every name comparison. */
function goalKeyset(after: GoalCursor | null): Prisma.Sql {
  if (!after) return Prisma.empty;
  const priority = priorityToColumn(after.priority);
  return Prisma.sql`AND (
    priority > ${priority}::smallint
    OR (priority = ${priority}::smallint
      AND name COLLATE "uk-x-icu" > ${after.name}::text COLLATE "uk-x-icu")
    OR (priority = ${priority}::smallint
      AND name COLLATE "uk-x-icu" = ${after.name}::text COLLATE "uk-x-icu"
      AND id > ${after.id}::uuid)
  )`;
}

@Injectable()
export class PrismaGoalRepository extends GoalRepository {
  async unarchivedOfProject(
    projectId: string,
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<{ id: string; completed: boolean }[]> {
    return prismaClientOf(tx).$queryRaw<{ id: string; completed: boolean }[]>`
      SELECT id::text AS id, status = 'completed' AS completed FROM app.goals
      WHERE project_id = ${projectId}::uuid AND workspace_id = ${workspaceId}::uuid
        AND archived_at IS NULL
      ORDER BY id`;
  }

  async idsOfProject(
    projectId: string,
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<string[]> {
    const rows = await prismaClientOf(tx).$queryRaw<{ id: string }[]>`
      SELECT id::text AS id FROM app.goals
      WHERE project_id = ${projectId}::uuid AND workspace_id = ${workspaceId}::uuid`;
    return rows.map((row) => row.id);
  }

  /** `list`'s keyset (ADR-013, ADR-018) over Active, non-archived Goals of the given Projects. */
  async eligibleIn(
    query: Parameters<GoalRepository['eligibleIn']>[0],
    tx: TransactionContext,
  ): ReturnType<GoalRepository['eligibleIn']> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { id: string; name: string; priority: number; project_id: string }[]
    >`
      SELECT id::text AS id, name, priority, project_id::text AS project_id
      FROM app.goals
      WHERE workspace_id = ${query.workspaceId}::uuid
        AND project_id = ANY(${query.projectIds}::uuid[])
        AND status = 'active' AND archived_at IS NULL ${goalKeyset(query.after)}
      ORDER BY priority ASC, name COLLATE "uk-x-icu" ASC, id ASC
      LIMIT ${query.take}`;
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      priority: priorityFromColumn(row.priority),
      projectId: row.project_id,
    }));
  }

  async prioritiesOf(
    goalIds: string[],
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<{ id: string; priority: Priority; projectId: string }[]> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { id: string; priority: number; project_id: string }[]
    >`
      SELECT id::text AS id, priority, project_id::text AS project_id
      FROM app.goals
      WHERE id = ANY(${goalIds}::uuid[]) AND workspace_id = ${workspaceId}::uuid`;
    return rows.map((row) => ({
      id: row.id,
      priority: priorityFromColumn(row.priority),
      projectId: row.project_id,
    }));
  }

  async priorityAndProgressOf(
    goalIds: string[],
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<{ id: string; priority: Priority; progress: number }[]> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { id: string; priority: number; progress: number }[]
    >`
      SELECT id::text AS id, priority, progress
      FROM app.goals
      WHERE id = ANY(${goalIds}::uuid[]) AND workspace_id = ${workspaceId}::uuid`;
    return rows.map((row) => ({
      id: row.id,
      priority: priorityFromColumn(row.priority),
      progress: row.progress,
    }));
  }

  async latestCompletionsOf(
    goalIds: string[],
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<{ goalId: string; completedAt: Date }[]> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { goal_id: string; completed_at: Date }[]
    >`
      SELECT goal_id::text AS goal_id, MAX(occurred_at) AS completed_at
      FROM app.goal_transitions
      WHERE goal_id = ANY(${goalIds}::uuid[]) AND workspace_id = ${workspaceId}::uuid
        AND kind = 'completed'
      GROUP BY goal_id`;
    return rows.map((row) => ({
      goalId: row.goal_id,
      completedAt: row.completed_at,
    }));
  }

  async summariesOf(
    goalIds: string[],
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<
    {
      id: string;
      name: string;
      archived: boolean;
      completed: boolean;
      projectId: string;
    }[]
  > {
    const rows = await prismaClientOf(tx).$queryRaw<
      {
        id: string;
        name: string;
        archived: boolean;
        completed: boolean;
        project_id: string;
      }[]
    >`
      SELECT id::text AS id, name, archived_at IS NOT NULL AS archived,
        status = 'completed' AS completed, project_id::text AS project_id
      FROM app.goals
      WHERE id = ANY(${goalIds}::uuid[]) AND workspace_id = ${workspaceId}::uuid`;
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      archived: row.archived,
      completed: row.completed,
      projectId: row.project_id,
    }));
  }

  async findById(
    id: string,
    tx: TransactionContext,
  ): Promise<{ workspaceId: string; goal: GoalView } | null> {
    const rows = await prismaClientOf(tx).$queryRaw<
      (GoalRow & { workspace_id: string })[]
    >`
      SELECT id::text AS id, workspace_id::text AS workspace_id, project_id::text AS project_id,
        name, description, priority, status::text AS status, archived_at IS NOT NULL AS archived,
        archived_with_project, progress, to_char(deadline, 'YYYY-MM-DD') AS deadline, version,
        created_at
      FROM app.goals WHERE id = ${id}::uuid`;
    const row = rows[0];
    return row
      ? { workspaceId: row.workspace_id, goal: toGoalView(row) }
      : null;
  }

  /**
   * Raw insert: the typed client maps `date` to `DateTime`, so `deadline` stays a `YYYY-MM-DD`
   * string (ADR-006). No pre-check: the unique index on `(project_id, name_key)` arbitrates (ADR-015).
   */
  async create(goal: NewGoal, tx: TransactionContext): Promise<GoalView> {
    try {
      const rows = await prismaClientOf(tx).$queryRaw<GoalRow[]>`
        INSERT INTO app.goals (workspace_id, project_id, name, name_key, description, priority, deadline)
        VALUES (
          ${goal.workspaceId}::uuid, ${goal.projectId}::uuid, ${goal.name}, ${goal.nameKey},
          ${goal.description}, ${priorityToColumn(goal.priority)}::smallint, ${goal.deadline}::date)
        RETURNING id::text AS id, project_id::text AS project_id, name, description, priority,
          status::text AS status, archived_at IS NOT NULL AS archived, archived_with_project,
          progress, to_char(deadline, 'YYYY-MM-DD') AS deadline, version, created_at`;
      return toGoalView(rows[0]!);
    } catch (error) {
      if (isGoalNameConflict(error)) throw new GoalNameTakenError();
      throw error;
    }
  }

  /** The guard `archived_at IS NULL` sits in the write itself (pattern 01); the unique index arbitrates names (ADR-015). */
  async update(
    fields: UpdateGoalFields,
    tx: TransactionContext,
  ): Promise<GoalView | null> {
    try {
      const rows = await prismaClientOf(tx).$queryRaw<GoalRow[]>`
        UPDATE app.goals SET
          name = ${fields.name}, name_key = ${fields.nameKey}, description = ${fields.description},
          priority = ${priorityToColumn(fields.priority)}::smallint, deadline = ${fields.deadline}::date,
          updated_at = now(), version = version + 1
        WHERE id = ${fields.id}::uuid AND version = ${fields.version} AND archived_at IS NULL
        RETURNING id::text AS id, project_id::text AS project_id, name, description, priority,
          status::text AS status, archived_at IS NOT NULL AS archived, archived_with_project,
          progress, to_char(deadline, 'YYYY-MM-DD') AS deadline, version, created_at`;
      return rows[0] ? toGoalView(rows[0]) : null;
    } catch (error) {
      if (isGoalNameConflict(error)) throw new GoalNameTakenError();
      throw error;
    }
  }

  /**
   * The guard is `id` + `version` + the previous progress + an active, non-archived Goal, so the
   * Event's `previous_progress` always matches the row and a concurrent Archive or Complete
   * leaves nothing to write (BR-010); status and archive state are never written.
   */
  async setProgress(
    fields: {
      id: string;
      version: number;
      previousProgress: number;
      progress: number;
    },
    tx: TransactionContext,
  ): Promise<GoalView | null> {
    const rows = await prismaClientOf(tx).$queryRaw<GoalRow[]>`
      UPDATE app.goals SET progress = ${fields.progress}::smallint, updated_at = now(),
        version = version + 1
      WHERE id = ${fields.id}::uuid AND version = ${fields.version}
        AND progress = ${fields.previousProgress}::smallint
        AND status = 'active' AND archived_at IS NULL
      RETURNING ${goalColumns}`;
    return rows[0] ? toGoalView(rows[0]) : null;
  }

  async appendProgressEvent(
    event: NewProgressEvent,
    tx: TransactionContext,
  ): Promise<void> {
    await prismaClientOf(tx).$executeRaw`
      INSERT INTO app.goal_progress_events
        (workspace_id, goal_id, previous_progress, new_progress, note, occurred_at)
      VALUES (${event.workspaceId}::uuid, ${event.goalId}::uuid,
        ${event.previousProgress}::smallint, ${event.newProgress}::smallint, ${event.note},
        ${event.occurredAt})`;
  }

  archiveWithProject(
    projectId: string,
    workspaceId: string,
    at: Date,
    tx: TransactionContext,
  ): Promise<string[]> {
    return this.cascade(projectId, workspaceId, at, 'archived', tx);
  }

  restoreWithProject(
    projectId: string,
    workspaceId: string,
    at: Date,
    tx: TransactionContext,
  ): Promise<string[]> {
    return this.cascade(projectId, workspaceId, at, 'restored', tx);
  }

  /**
   * The Goals are locked in ascending ID (the Project row is already held by the caller), written
   * by one `UPDATE … RETURNING` and followed by one history `INSERT`; no row, no history.
   */
  private async cascade(
    projectId: string,
    workspaceId: string,
    at: Date,
    kind: 'archived' | 'restored',
    tx: TransactionContext,
  ): Promise<string[]> {
    const client = prismaClientOf(tx);
    const { set, guard } = {
      archived: {
        set: Prisma.sql`archived_at = ${at}, archived_with_project = true`,
        guard: Prisma.sql`archived_at IS NULL`,
      },
      restored: {
        set: Prisma.sql`archived_at = NULL, archived_with_project = false`,
        guard: Prisma.sql`archived_with_project`,
      },
    }[kind];
    const rows = await client.$queryRaw<{ id: string }[]>`
      UPDATE app.goals SET ${set}, updated_at = now(), version = version + 1
      WHERE id IN (
        SELECT id FROM app.goals
        WHERE project_id = ${projectId}::uuid AND workspace_id = ${workspaceId}::uuid AND ${guard}
        ORDER BY id FOR UPDATE)
      AND ${guard}
      RETURNING id::text AS id`;
    const ids = rows.map((row) => row.id).sort();
    if (ids.length === 0) return ids;
    await client.$executeRaw`
      INSERT INTO app.goal_transitions (workspace_id, goal_id, kind, occurred_at)
      SELECT ${workspaceId}::uuid, id, ${kind}::app.goal_transition_kind, ${at}
      FROM unnest(${ids}::uuid[]) AS id`;
    return ids;
  }

  archive(
    id: string,
    at: Date,
    tx: TransactionContext,
  ): Promise<GoalView | null> {
    return this.transition(id, at, 'archived', tx);
  }

  restore(
    id: string,
    at: Date,
    tx: TransactionContext,
  ): Promise<GoalView | null> {
    return this.transition(id, at, 'restored', tx);
  }

  complete(
    id: string,
    at: Date,
    tx: TransactionContext,
  ): Promise<GoalView | null> {
    return this.transition(id, at, 'completed', tx);
  }

  reopen(
    id: string,
    at: Date,
    tx: TransactionContext,
  ): Promise<GoalView | null> {
    return this.transition(id, at, 'reopened', tx);
  }

  /** One conditional write guarded by the opposite state (pattern 01); the history row follows only when it hit a row. */
  private async transition(
    id: string,
    at: Date,
    kind: 'archived' | 'restored' | 'completed' | 'reopened',
    tx: TransactionContext,
  ): Promise<GoalView | null> {
    const client = prismaClientOf(tx);
    const { set, guard } = {
      archived: {
        set: Prisma.sql`archived_at = ${at}`,
        guard: Prisma.sql`archived_at IS NULL`,
      },
      restored: {
        set: Prisma.sql`archived_at = NULL, archived_with_project = false`,
        guard: Prisma.sql`archived_at IS NOT NULL`,
      },
      completed: {
        set: Prisma.sql`status = 'completed'::app.goal_status`,
        guard: Prisma.sql`status = 'active' AND archived_at IS NULL AND progress = 100`,
      },
      reopened: {
        set: Prisma.sql`status = 'active'::app.goal_status`,
        guard: Prisma.sql`status = 'completed' AND archived_at IS NULL`,
      },
    }[kind];
    const rows = await client.$queryRaw<(GoalRow & { workspace_id: string })[]>`
      UPDATE app.goals SET ${set}, updated_at = now(), version = version + 1
      WHERE id = ${id}::uuid AND ${guard}
      RETURNING ${goalColumns}`;
    const row = rows[0];
    if (!row) return null;
    await client.$executeRaw`
      INSERT INTO app.goal_transitions (workspace_id, goal_id, kind, occurred_at)
      VALUES (${row.workspace_id}::uuid, ${id}::uuid, ${kind}::app.goal_transition_kind, ${at})`;
    return toGoalView(row);
  }

  /** ADR-013 keyset over (priority, name, id), ADR-018 `uk-x-icu` on every name comparison; bound parameters only. */
  async list(
    query: Parameters<GoalRepository['list']>[0],
    tx: TransactionContext,
  ): Promise<GoalView[]> {
    const view = {
      active: Prisma.sql`AND archived_at IS NULL`,
      archived: Prisma.sql`AND archived_at IS NOT NULL`,
      all: Prisma.empty,
    }[query.view];
    const status = query.status
      ? Prisma.sql`AND status = ${query.status}::app.goal_status`
      : Prisma.empty;
    const project = query.projectId
      ? Prisma.sql`AND project_id = ${query.projectId}::uuid`
      : Prisma.empty;
    const priority = query.priority
      ? Prisma.sql`AND priority = ${priorityToColumn(query.priority)}::smallint`
      : Prisma.empty;
    const keyset = goalKeyset(query.after);
    const rows = await prismaClientOf(tx).$queryRaw<GoalRow[]>`
      SELECT id::text AS id, project_id::text AS project_id, name, description, priority,
        status::text AS status, archived_at IS NOT NULL AS archived, archived_with_project,
        progress, to_char(deadline, 'YYYY-MM-DD') AS deadline, version, created_at
      FROM app.goals
      WHERE workspace_id = ${query.workspaceId}::uuid ${view} ${status} ${project} ${priority} ${keyset}
      ORDER BY priority ASC, name COLLATE "uk-x-icu" ASC, id ASC
      LIMIT ${query.take}`;
    return rows.map(toGoalView);
  }

  /** A `LEFT JOIN LATERAL` keeps the count on an empty page: one row with null Event columns. */
  async progressEventPageOf(
    query: Parameters<GoalRepository['progressEventPageOf']>[0],
    tx: TransactionContext,
  ): Promise<{ rows: ProgressEventRow[]; totalCount: number }> {
    const { goalId, workspaceId, after, take } = query;
    const keyset = after
      ? Prisma.sql`AND (occurred_at, id) < (${after.occurredAt.toISOString()}::timestamptz, ${after.id}::uuid)`
      : Prisma.empty;
    const found = await prismaClientOf(tx).$queryRaw<
      {
        total: number;
        id: string | null;
        previous_progress: number | null;
        new_progress: number | null;
        note: string | null;
        occurred_at: Date | null;
      }[]
    >`
      WITH total AS (
        SELECT count(*)::int AS n FROM app.goal_progress_events
        WHERE goal_id = ${goalId}::uuid AND workspace_id = ${workspaceId}::uuid)
      SELECT total.n AS total, e.id::text AS id, e.previous_progress, e.new_progress, e.note,
        e.occurred_at
      FROM total LEFT JOIN LATERAL (
        SELECT id, previous_progress, new_progress, note, occurred_at
        FROM app.goal_progress_events
        WHERE goal_id = ${goalId}::uuid AND workspace_id = ${workspaceId}::uuid ${keyset}
        ORDER BY occurred_at DESC, id DESC LIMIT ${take}) e ON true
      ORDER BY e.occurred_at DESC, e.id DESC`;
    const rows = found.flatMap((row) =>
      row.id === null
        ? []
        : [
            {
              id: row.id,
              previousProgress: row.previous_progress!,
              newProgress: row.new_progress!,
              note: row.note,
              occurredAt: row.occurred_at!,
            },
          ],
    );
    return { rows, totalCount: found[0]!.total };
  }

  /** `COUNT(*)::int` keeps the count a JS number; the group key is ordered as a uuid. */
  async countByProject(
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<ProjectGoalCount[]> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { project: string; goal_count: number }[]
    >`
      SELECT project_id::text AS project, COUNT(*)::int AS goal_count
      FROM app.goals WHERE workspace_id = ${workspaceId}::uuid
      GROUP BY project_id ORDER BY project_id`;
    return rows.map((row) => ({
      projectId: row.project,
      goalCount: row.goal_count,
    }));
  }

  async findForShare(
    id: string,
    tx: TransactionContext,
  ): Promise<GoalLockView | null> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { status: GoalStatus; archived: boolean; created_at: Date }[]
    >`
      SELECT status::text AS status, archived_at IS NOT NULL AS archived, created_at
      FROM app.goals WHERE id = ${id}::uuid FOR SHARE`;
    const row = rows[0];
    return row
      ? {
          status: row.status,
          archived: row.archived,
          createdAt: row.created_at,
        }
      : null;
  }

  async findRefsByIds(
    ids: string[],
    tx: TransactionContext,
  ): Promise<{ id: string; workspaceId: string; projectId: string }[]> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { id: string; workspace_id: string; project_id: string }[]
    >`
      SELECT id::text AS id, workspace_id::text AS workspace_id, project_id::text AS project_id
      FROM app.goals WHERE id = ANY(${ids}::uuid[])`;
    return rows.map((row) => ({
      id: row.id,
      workspaceId: row.workspace_id,
      projectId: row.project_id,
    }));
  }

  /** `ORDER BY id` under `FOR SHARE` locks the rows in ascending ID (D-06-14). */
  async findManyForShare(
    ids: string[],
    tx: TransactionContext,
  ): Promise<(GoalLockView & { id: string })[]> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { id: string; status: GoalStatus; archived: boolean; created_at: Date }[]
    >`
      SELECT id::text AS id, status::text AS status, archived_at IS NOT NULL AS archived,
        created_at
      FROM app.goals WHERE id = ANY(${ids}::uuid[]) ORDER BY id FOR SHARE`;
    return rows.map((row) => ({
      id: row.id,
      status: row.status,
      archived: row.archived,
      createdAt: row.created_at,
    }));
  }

  async transitionsOf(
    id: string,
    tx: TransactionContext,
  ): Promise<Transition[]> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { kind: GoalTransitionKind; occurred_at: Date }[]
    >`
      SELECT kind::text AS kind, occurred_at
      FROM app.goal_transitions WHERE goal_id = ${id}::uuid
      ORDER BY occurred_at, created_at, id`;
    return rows.map((row) => ({ kind: row.kind, occurredAt: row.occurred_at }));
  }

  /**
   * Starts from the Workspace's Goals, so each comes once and the Events are probed through
   * `(goal_id, occurred_at, id)`; `goal_progress_events` has no index by Workspace.
   */
  async goalIdsWithProgressIn(
    query: Parameters<GoalRepository['goalIdsWithProgressIn']>[0],
    tx: TransactionContext,
  ): Promise<string[]> {
    const rows = await prismaClientOf(tx).$queryRaw<{ id: string }[]>`
      SELECT g.id::text AS id FROM app.goals g
      WHERE g.workspace_id = ${query.workspaceId}::uuid AND EXISTS (
        SELECT 1 FROM app.goal_progress_events e
        WHERE e.goal_id = g.id AND e.workspace_id = g.workspace_id
          AND e.occurred_at >= ${query.from.toISOString()}::timestamptz
          AND e.occurred_at < ${query.before.toISOString()}::timestamptz)`;
    return rows.map((row) => row.id);
  }

  /** Two one-row index reads per given ID, never a Goal's whole history. */
  async startAndEndProgressOf(
    query: Parameters<GoalRepository['startAndEndProgressOf']>[0],
    tx: TransactionContext,
  ): Promise<{ goalId: string; start: number; end: number }[]> {
    const lastBefore = (instant: Date) => Prisma.sql`
      SELECT new_progress FROM app.goal_progress_events
      WHERE goal_id = given.id AND workspace_id = ${query.workspaceId}::uuid
        AND occurred_at < ${instant.toISOString()}::timestamptz
      ORDER BY occurred_at DESC, id DESC LIMIT 1`;
    const rows = await prismaClientOf(tx).$queryRaw<
      { goal_id: string; start_progress: number; end_progress: number }[]
    >`
      SELECT given.id::text AS goal_id, COALESCE(s.new_progress, 0) AS start_progress,
        COALESCE(e.new_progress, 0) AS end_progress
      FROM unnest(${query.goalIds}::uuid[]) AS given(id)
      LEFT JOIN LATERAL (${lastBefore(query.from)}) s ON true
      LEFT JOIN LATERAL (${lastBefore(query.before)}) e ON true`;
    return rows.map((row) => ({
      goalId: row.goal_id,
      start: row.start_progress,
      end: row.end_progress,
    }));
  }
}
