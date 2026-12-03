import type { Page } from '../../../common/page.js';
import type { Priority } from '../../../common/priority.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import type { GoalArchiveView, GoalStatus } from '../domain/goal-filters.js';
import { formatGoalCursor, type GoalCursor } from './goal-cursor.js';
import type { GoalDetailsView, GoalRepository } from './goal-repository.js';

/** FR-013: one page of the caller's Goals with their Projects; reads one row beyond `limit` (ADR-013). */
export class ListGoals {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly goals: GoalRepository,
    private readonly projectReferences: ProjectReferences,
  ) {}

  execute(command: {
    userId: string;
    view: GoalArchiveView;
    status: GoalStatus | null;
    projectId: string | null;
    priority: Priority | null;
    limit: number;
    after: GoalCursor | null;
  }): Promise<Page<GoalDetailsView>> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const rows = await this.goals.list(
        {
          workspaceId,
          view: command.view,
          status: command.status,
          projectId: command.projectId,
          priority: command.priority,
          after: command.after,
          take: command.limit + 1,
        },
        tx,
      );
      const goals = rows.slice(0, command.limit);
      const last = goals.at(-1);
      if (!last) return { items: [], nextCursor: null };
      const projects = await this.projectReferences.summariesOf(
        {
          projectIds: [...new Set(goals.map((goal) => goal.projectId))],
          caller: { userId: command.userId, workspaceId },
        },
        tx,
      );
      return {
        items: goals.map((goal) => ({
          ...goal,
          project: projects.get(goal.projectId)!,
        })),
        nextCursor: rows.length > command.limit ? formatGoalCursor(last) : null,
      };
    });
  }
}
