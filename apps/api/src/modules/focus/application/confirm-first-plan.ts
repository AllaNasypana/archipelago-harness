import type { Clock } from '../../../common/clock.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import type { WeekLock } from '../../weeks/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { StalePlanWriteError } from '../domain/errors.js';
import { planTotalsOf } from '../domain/weekly-plan.js';
import type {
  PlanGoal,
  StoredPlan,
  WeeklyPlanRepository,
} from './weekly-plan-repository.js';

export type ConfirmedPlan = StoredPlan & ReturnType<typeof planTotalsOf>;

/** The first plan of a week (BR-019, BR-020, D41): ADR-014 lock order, one transaction. */
export class ConfirmFirstPlan {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly goalReferences: GoalReferences,
    private readonly weekLock: WeekLock,
    private readonly plans: WeeklyPlanRepository,
    private readonly clock: Clock,
  ) {}

  execute(command: {
    userId: string;
    week: string;
    goals: PlanGoal[];
  }): Promise<ConfirmedPlan> {
    const { userId, week, goals } = command;
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(userId, tx);
      const caller = { userId, workspaceId };
      const refs = [];
      for (const { goalId } of goals) {
        refs.push(await this.goalReferences.refOf({ goalId, caller }, tx));
      }
      await this.weekLock.assertOpen(workspaceId, [week], tx);
      await this.goalReferences.lockForPlan({ goals: refs, caller }, tx);
      const stored = await this.plans.createFirst(
        { workspaceId, weekStart: week, confirmedAt: this.clock.now(), goals },
        tx,
      );
      if (!stored) throw new StalePlanWriteError();
      return {
        ...stored,
        ...planTotalsOf(stored.goals.map((goal) => goal.plannedAttention)),
      };
    });
  }
}
