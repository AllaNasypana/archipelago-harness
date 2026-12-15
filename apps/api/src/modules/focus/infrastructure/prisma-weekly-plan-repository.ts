import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  WeeklyPlanRepository,
  type PlanGoal,
  type StoredPlan,
} from '../application/weekly-plan-repository.js';

export class PrismaWeeklyPlanRepository extends WeeklyPlanRepository {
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
}
