import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import { KeptGoalsRepository } from '../application/kept-goals-repository.js';
import type { ReviewedGoal } from '../application/week-review.js';

type KeptGoalRow = {
  goal_id: string;
  goal_name: string;
  goal_completed: boolean;
  goal_archived: boolean;
  project_id: string;
  project_name: string;
  project_archived: boolean;
};

export class PrismaKeptGoalsRepository extends KeptGoalsRepository {
  async insertAll(
    input: { workspaceId: string; weekStart: string; goals: ReviewedGoal[] },
    tx: TransactionContext,
  ): Promise<void> {
    const { workspaceId, weekStart, goals } = input;
    if (goals.length === 0) return;
    // In ascending Goal ID, the order in which Archive of a Project locks its Goals.
    await prismaClientOf(tx).$executeRaw`
      INSERT INTO app.reflection_goals
        (workspace_id, week_start, goal_id, goal_name, goal_completed, goal_archived,
          project_id, project_name, project_archived)
      SELECT ${workspaceId}::uuid, ${weekStart}::date, t.goal_id, t.goal_name, t.goal_completed,
        t.goal_archived, t.project_id, t.project_name, t.project_archived
      FROM unnest(
        ${goals.map((goal) => goal.goalId)}::uuid[],
        ${goals.map((goal) => goal.name)}::text[],
        ${goals.map((goal) => goal.completed)}::boolean[],
        ${goals.map((goal) => goal.archived)}::boolean[],
        ${goals.map((goal) => goal.project.id)}::uuid[],
        ${goals.map((goal) => goal.project.name)}::text[],
        ${goals.map((goal) => goal.project.archived)}::boolean[]
      ) AS t(goal_id, goal_name, goal_completed, goal_archived,
        project_id, project_name, project_archived)
      ORDER BY t.goal_id`;
  }

  async find(
    { workspaceId, weekStart }: { workspaceId: string; weekStart: string },
    tx: TransactionContext,
  ): Promise<ReviewedGoal[]> {
    const rows = await prismaClientOf(tx).$queryRaw<KeptGoalRow[]>`
      SELECT goal_id, goal_name, goal_completed, goal_archived,
        project_id, project_name, project_archived
      FROM app.reflection_goals
      WHERE workspace_id = ${workspaceId}::uuid AND week_start = ${weekStart}::date`;
    return rows.map((row) => ({
      goalId: row.goal_id,
      name: row.goal_name,
      completed: row.goal_completed,
      archived: row.goal_archived,
      project: {
        id: row.project_id,
        name: row.project_name,
        archived: row.project_archived,
      },
    }));
  }
}
