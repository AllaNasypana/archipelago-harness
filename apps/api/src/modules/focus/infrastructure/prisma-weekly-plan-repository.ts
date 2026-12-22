import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  WeeklyPlanRepository,
  type PlanGoal,
  type StoredPlan,
  type StoredPlanHistory,
  type StoredPlanVersion,
} from '../application/weekly-plan-repository.js';

export class PrismaWeeklyPlanRepository extends WeeklyPlanRepository {
  async findCurrentContaining(
    query: Parameters<WeeklyPlanRepository['findCurrentContaining']>[0],
    tx: TransactionContext,
  ): Promise<{ weekStart: string; goalIds: string[] }[]> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { week_start: string; goal_ids: string[] }[]
    >`
      SELECT to_char(p.week_start, 'YYYY-MM-DD') AS week_start,
        array_agg(g.goal_id::text ORDER BY g.goal_id) AS goal_ids
      FROM app.weekly_plans p
      JOIN app.weekly_plan_versions v ON v.plan_id = p.id AND v.number = p.version
      JOIN app.weekly_plan_version_goals g ON g.version_id = v.id
      WHERE p.workspace_id = ${query.workspaceId}::uuid
        AND p.week_start BETWEEN ${query.fromWeekStart}::date AND ${query.toWeekStart}::date
        AND g.goal_id = ANY(${query.goalIds}::uuid[])
      GROUP BY p.week_start
      ORDER BY p.week_start`;
    return rows.map((row) => ({
      weekStart: row.week_start,
      goalIds: row.goal_ids,
    }));
  }

  /** One statement, so `version` and the versions are consistent; Goals in current plan order. */
  async findVersions(
    query: { workspaceId: string; weekStart: string },
    tx: TransactionContext,
  ): Promise<StoredPlanHistory | null> {
    const rows = await prismaClientOf(tx).$queryRaw<
      {
        week_start: string;
        version: number;
        number: number;
        confirmed_at: Date;
        goal_id: string;
        planned_attention: number;
      }[]
    >`
      SELECT to_char(p.week_start, 'YYYY-MM-DD') AS week_start, p.version, v.number,
        v.confirmed_at, g.goal_id::text AS goal_id, g.planned_attention
      FROM app.weekly_plans p
      JOIN app.weekly_plan_versions v ON v.plan_id = p.id
      JOIN app.weekly_plan_version_goals g ON g.version_id = v.id
      JOIN app.weekly_plan_goal_positions pos ON pos.plan_id = p.id AND pos.goal_id = g.goal_id
      WHERE p.workspace_id = ${query.workspaceId}::uuid AND p.week_start = ${query.weekStart}::date
      ORDER BY v.number DESC, pos.position`;
    const first = rows[0];
    if (!first) return null;
    const versions: StoredPlanVersion[] = [];
    for (const row of rows) {
      let version = versions.at(-1);
      if (version?.number !== row.number) {
        version = {
          number: row.number,
          confirmedAt: row.confirmed_at,
          goals: [],
        };
        versions.push(version);
      }
      version.goals.push({
        goalId: row.goal_id,
        plannedAttention: row.planned_attention,
      });
    }
    return { weekStart: first.week_start, version: first.version, versions };
  }

  /** One statement, so the version and its Goals are consistent; `week_start` read as text. */
  async findCurrent(
    query: { workspaceId: string; weekStart: string },
    tx: TransactionContext,
  ): Promise<StoredPlan | null> {
    const rows = await prismaClientOf(tx).$queryRaw<
      {
        week_start: string;
        version: number;
        confirmed_at: Date;
        goal_id: string;
        planned_attention: number;
      }[]
    >`
      SELECT to_char(p.week_start, 'YYYY-MM-DD') AS week_start, p.version, v.confirmed_at,
        g.goal_id::text AS goal_id, g.planned_attention
      FROM app.weekly_plans p
      JOIN app.weekly_plan_versions v ON v.plan_id = p.id AND v.number = p.version
      JOIN app.weekly_plan_version_goals g ON g.version_id = v.id
      JOIN app.weekly_plan_goal_positions pos ON pos.plan_id = p.id AND pos.goal_id = g.goal_id
      WHERE p.workspace_id = ${query.workspaceId}::uuid AND p.week_start = ${query.weekStart}::date
      ORDER BY pos.position`;
    const first = rows[0];
    if (!first) return null;
    return {
      weekStart: first.week_start,
      version: first.version,
      confirmedAt: first.confirmed_at,
      goals: rows.map((row) => ({
        goalId: row.goal_id,
        plannedAttention: row.planned_attention,
      })),
    };
  }

  /**
   * `ON CONFLICT DO NOTHING` answers both an existing plan and a lost race (R9): no row back is
   * `null`, with nothing written.
   */
  async createFirst(
    plan: {
      workspaceId: string;
      weekStart: string;
      confirmedAt: Date;
      goals: PlanGoal[];
    },
    tx: TransactionContext,
  ): Promise<StoredPlan | null> {
    const client = prismaClientOf(tx);
    const { workspaceId, weekStart, confirmedAt, goals } = plan;
    const planRows = await client.$queryRaw<{ id: string }[]>`
      INSERT INTO app.weekly_plans (workspace_id, week_start)
      VALUES (${workspaceId}::uuid, ${weekStart}::date)
      ON CONFLICT (workspace_id, week_start) DO NOTHING
      RETURNING id`;
    const planId = planRows[0]?.id;
    if (!planId) return null;

    const version = await client.weeklyPlanVersion.create({
      data: { workspaceId, planId, number: 1, confirmedAt },
      select: { id: true },
    });
    await client.weeklyPlanVersionGoal.createMany({
      data: goals.map((goal) => ({
        workspaceId,
        versionId: version.id,
        goalId: goal.goalId,
        plannedAttention: goal.plannedAttention,
      })),
    });
    await client.weeklyPlanGoalPosition.createMany({
      data: goals.map((goal, index) => ({
        workspaceId,
        planId,
        goalId: goal.goalId,
        position: index + 1,
      })),
    });
    return { weekStart, version: 1, confirmedAt, goals };
  }

  /** The plan row `FOR UPDATE` (no `UPDATE`, so no revision bump), then what a save compares. */
  async lockForSave(
    query: { workspaceId: string; weekStart: string },
    tx: TransactionContext,
  ): Promise<{
    planId: string;
    version: number;
    current: StoredPlan;
    order: string[];
  } | null> {
    const client = prismaClientOf(tx);
    const rows = await client.$queryRaw<{ id: string; version: number }[]>`
      SELECT id, version FROM app.weekly_plans
      WHERE workspace_id = ${query.workspaceId}::uuid AND week_start = ${query.weekStart}::date
      FOR UPDATE`;
    const plan = rows[0];
    if (!plan) return null;
    const current = await this.findCurrent(query, tx);
    if (!current) throw new Error('focus: locked plan has no Current version');
    const positions = await client.$queryRaw<{ goal_id: string }[]>`
      SELECT goal_id::text AS goal_id FROM app.weekly_plan_goal_positions
      WHERE plan_id = ${plan.id}::uuid ORDER BY position`;
    return {
      planId: plan.id,
      version: plan.version,
      current,
      order: positions.map((row) => row.goal_id),
    };
  }

  /** The ADR-012 conditional write: 0 rows updated means the plan moved on; nothing is inserted. */
  async addVersion(
    input: {
      workspaceId: string;
      planId: string;
      expectedVersion: number;
      confirmedAt: Date;
      goals: PlanGoal[];
    },
    tx: TransactionContext,
  ): Promise<boolean> {
    const client = prismaClientOf(tx);
    const { workspaceId, planId, expectedVersion, confirmedAt, goals } = input;
    const { count } = await client.weeklyPlan.updateMany({
      where: { id: planId, workspaceId, version: expectedVersion },
      data: { version: { increment: 1 } },
    });
    if (count === 0) return false;
    const version = await client.weeklyPlanVersion.create({
      data: { workspaceId, planId, number: expectedVersion + 1, confirmedAt },
      select: { id: true },
    });
    await client.weeklyPlanVersionGoal.createMany({
      data: goals.map((goal) => ({
        workspaceId,
        versionId: version.id,
        goalId: goal.goalId,
        plannedAttention: goal.plannedAttention,
      })),
    });
    return true;
  }

  async reorder(
    input: { workspaceId: string; planId: string; order: string[] },
    tx: TransactionContext,
  ): Promise<void> {
    const { workspaceId, planId, order } = input;
    const positions = order.map((_, index) => index + 1);
    await prismaClientOf(tx).$executeRaw`
      INSERT INTO app.weekly_plan_goal_positions (workspace_id, plan_id, goal_id, position)
      SELECT ${workspaceId}::uuid, ${planId}::uuid, t.goal_id, t.position
      FROM unnest(${order}::uuid[], ${positions}::int[]) AS t(goal_id, position)
      ON CONFLICT (plan_id, goal_id) DO UPDATE SET position = EXCLUDED.position
      WHERE weekly_plan_goal_positions.position IS DISTINCT FROM EXCLUDED.position`;
  }
}
