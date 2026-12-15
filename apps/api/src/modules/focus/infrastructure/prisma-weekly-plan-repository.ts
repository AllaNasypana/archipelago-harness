import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  WeeklyPlanRepository,
  type PlanGoal,
  type StoredPlan,
} from '../application/weekly-plan-repository.js';

export class PrismaWeeklyPlanRepository extends WeeklyPlanRepository {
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
