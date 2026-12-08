import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import { assertWorkspaceResource } from '../../workspaces/contracts/index.js';
import type { WeekCalendar } from '../../weeks/contracts/index.js';
import {
  GoalArchivedError,
  GoalCompletedError,
  GoalNotActiveOnDateError,
  GoalProjectArchivedError,
} from '../domain/errors.js';
import { wasEligibleDuring } from '../domain/goal-activity.js';
import type { GoalRepository } from './goal-repository.js';

export type Caller = { userId: string; workspaceId: string };
export type GoalRef = { goalId: string; projectId: string };

/**
 * What `contributions` asks of `goals` (BR-014, D-04-08): inside the caller's transaction, locks the
 * Project and then the Goal `FOR SHARE` and refuses a Goal that cannot take a Contribution on `date`;
 * `refOf` only reads the Goal's Project.
 */
export class GoalReferences {
  constructor(
    private readonly goals: GoalRepository,
    private readonly projects: ProjectReferences,
    private readonly weeks: WeekCalendar,
  ) {}

  /** A new Contribution: refuses a Completed, archived or archived-Project Goal (D-04-20). */
  lockForNew(
    ref: { goalId: string; date: string; caller: Caller },
    tx: TransactionContext,
  ): Promise<GoalRef> {
    return this.lock(ref, true, tx);
  }

  /** An existing Contribution: a Completed Goal is accepted; `date` is null for Delete. */
  lockForExisting(
    ref: { goalId: string; date: string | null; caller: Caller },
    tx: TransactionContext,
  ): Promise<GoalRef> {
    return this.lock(ref, false, tx);
  }

  /** A stored Contribution's Goal: no lock, no lifecycle or week check; only the Workspace scope. */
  refOf(
    ref: { goalId: string; caller: Caller },
    tx: TransactionContext,
  ): Promise<GoalRef> {
    return this.ownedGoal(ref.goalId, ref.caller, tx);
  }

  /** The Goal's Project, read with no lock; `404`/`403` outside the caller's Workspace. */
  private async ownedGoal(
    goalId: string,
    caller: Caller,
    tx: TransactionContext,
  ): Promise<GoalRef> {
    const found = await this.goals.findById(goalId, tx);
    assertWorkspaceResource({
      resourceType: 'goal',
      resource: found && {
        id: found.goal.id,
        ownerWorkspaceId: found.workspaceId,
      },
      caller,
    });
    return { goalId, projectId: found!.goal.projectId };
  }

  private async lock(
    ref: { goalId: string; date: string | null; caller: Caller },
    refuseCompleted: boolean,
    tx: TransactionContext,
  ): Promise<GoalRef> {
    const { goalId, date, caller } = ref;
    const { projectId } = await this.ownedGoal(goalId, caller, tx);
    const project = await this.projects.lockOfChild({ projectId, caller }, tx);
    const goal = await this.goals.findForShare(goalId, tx);
    if (!goal) throw new Error(`Goal ${goalId} is missing`);

    if (project.archived) throw new GoalProjectArchivedError();
    if (goal.archived) throw new GoalArchivedError();
    if (refuseCompleted && goal.status === 'completed') {
      throw new GoalCompletedError();
    }
    if (date !== null) {
      const day = await this.weeks.dayBounds(caller.workspaceId, date, tx);
      if (day.end > goal.createdAt) {
        const transitions = await this.goals.transitionsOf(goalId, tx);
        if (
          !wasEligibleDuring(goal.createdAt, transitions, day.start, day.end)
        ) {
          throw new GoalNotActiveOnDateError();
        }
      }
    }
    return { goalId, projectId };
  }
}
