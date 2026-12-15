import type { Clock } from '../../../common/clock.js';
import type {
  TransactionContext,
  UnitOfWork,
} from '../../../common/unit-of-work.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import type { WeekCalendar, WeekLock } from '../../weeks/contracts/index.js';
import {
  assertWorkspaceResource,
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import {
  GoalArchivedError,
  GoalCompletedError,
  GoalProgressUnchangedError,
  GoalProjectArchivedError,
  GoalStaleWriteError,
} from '../domain/errors.js';
import type { GoalDetailsView, GoalRepository } from './goal-repository.js';

/**
 * FR-026, BR-016, BR-017: sets the progress of a Goal of the caller's Workspace and appends one
 * Progress Event, conditional on `version` (ADR-012). Lock order of ADR-014: the week of the
 * `Clock` instant, then the Project, then the Goal row. Under those locks the refusals run in one
 * order: finalized week, archived Project, archived Goal, Completed Goal, stale `version`, same
 * value (BR-009, BR-010, BR-011); the guarded write refuses a Goal that changed since the load.
 */
export class UpdateGoalProgress {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly goals: GoalRepository,
    private readonly projectReferences: ProjectReferences,
    private readonly weekCalendar: WeekCalendar,
    private readonly weekLock: WeekLock,
    private readonly clock: Clock,
  ) {}

  execute(command: {
    userId: string;
    goalId: string;
    progress: number;
    note: string | null;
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
      const { projectId, progress: previousProgress } = found!.goal;
      const occurredAt = this.clock.now();
      const weeks = await this.weekCalendar.weeksOfInstants(
        workspaceId,
        [occurredAt],
        tx,
      );
      await this.weekLock.assertOpen(
        workspaceId,
        weeks.map(({ weekStart }) => weekStart),
        tx,
      );
      const lock = await this.projectReferences.lockOfChild(
        { projectId, caller },
        tx,
      );
      if (lock.archived) throw new GoalProjectArchivedError();
      if (found!.goal.archived) throw new GoalArchivedError();
      if (found!.goal.status === 'completed') throw new GoalCompletedError();
      if (found!.goal.version !== command.version) {
        throw new GoalStaleWriteError();
      }
      if (previousProgress === command.progress) {
        throw new GoalProgressUnchangedError();
      }
      const updated = await this.goals.setProgress(
        {
          id: command.goalId,
          version: command.version,
          previousProgress,
          progress: command.progress,
        },
        tx,
      );
      if (!updated) throw await this.refusalAfterLostWrite(command.goalId, tx);
      await this.goals.appendProgressEvent(
        {
          workspaceId,
          goalId: command.goalId,
          previousProgress,
          newProgress: command.progress,
          note: command.note,
          occurredAt,
        },
        tx,
      );
      const project = await this.projectReferences.summaryOf(
        { projectId, caller },
        tx,
      );
      return { ...updated, project };
    });
  }

  private async refusalAfterLostWrite(
    goalId: string,
    tx: TransactionContext,
  ): Promise<Error> {
    const current = await this.goals.findById(goalId, tx);
    if (current?.goal.archived) return new GoalArchivedError();
    if (current?.goal.status === 'completed') return new GoalCompletedError();
    return new GoalStaleWriteError();
  }
}
