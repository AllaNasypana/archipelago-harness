import { nameKey } from '../../../common/name.js';
import type { Priority } from '../../../common/priority.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import type { WeekCalendar } from '../../weeks/contracts/index.js';
import {
  assertWorkspaceResource,
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import {
  GoalArchivedError,
  GoalDeadlineBeforeTodayError,
  GoalProjectArchivedError,
  GoalStaleWriteError,
} from '../domain/errors.js';
import { isDeadlineRefused } from '../domain/goal-deadline.js';
import type { GoalDetailsView, GoalRepository } from './goal-repository.js';

/**
 * FR-018, BR-010: edits an Active or Completed Goal of the caller's Workspace, conditional on
 * `version` (ADR-012). Refusals in D-03-25 order: Project archived, Goal archived, stale; then a
 * changed Deadline before today of the Workspace (D-04-18), before the write.
 */
export class UpdateGoal {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly goals: GoalRepository,
    private readonly projectReferences: ProjectReferences,
    private readonly weekCalendar: WeekCalendar,
  ) {}

  execute(command: {
    userId: string;
    goalId: string;
    name: string;
    description: string | null;
    priority: Priority;
    deadline: string | null;
    version: number;
  }): Promise<GoalDetailsView> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const caller = { userId: command.userId, workspaceId };
      const found = await this.goals.findById(command.goalId, tx);
      assertWorkspaceResource({
        resourceType: 'goal',
        resource: found && {
          id: found.goal.id,
          ownerWorkspaceId: found.workspaceId,
        },
        caller,
      });
      const { projectId, archived } = found!.goal;
      const lock = await this.projectReferences.lockOfChild(
        { projectId, caller },
        tx,
      );
      if (lock.archived) throw new GoalProjectArchivedError();
      if (archived) throw new GoalArchivedError();
      if (found!.goal.version !== command.version) {
        throw new GoalStaleWriteError();
      }
      if (
        command.deadline !== null &&
        command.deadline !== found!.goal.deadline
      ) {
        const today = await this.weekCalendar.today(workspaceId, tx);
        const refused = isDeadlineRefused(
          { deadline: command.deadline, stored: found!.goal.deadline },
          today,
        );
        if (refused) throw new GoalDeadlineBeforeTodayError();
      }
      const updated = await this.goals.update(
        {
          id: command.goalId,
          version: command.version,
          name: command.name,
          nameKey: nameKey(command.name),
          description: command.description,
          priority: command.priority,
          deadline: command.deadline,
        },
        tx,
      );
      if (!updated) {
        const current = await this.goals.findById(command.goalId, tx);
        if (current?.goal.archived) throw new GoalArchivedError();
        throw new GoalStaleWriteError();
      }
      const project = await this.projectReferences.summaryOf(
        { projectId, caller },
        tx,
      );
      return { ...updated, project };
    });
  }
}
