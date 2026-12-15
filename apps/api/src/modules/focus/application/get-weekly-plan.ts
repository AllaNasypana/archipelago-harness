import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import type {
  WeeklyPlanAssembler,
  WeeklyPlanRead,
} from './weekly-plan-assembler.js';
import type { WeeklyPlanRepository } from './weekly-plan-repository.js';

/**
 * The Current version of a week's plan, or none (BR-020, D-06-13); writes nothing, takes no
 * lock.
 */
export class GetWeeklyPlan {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly plans: WeeklyPlanRepository,
    private readonly assembler: WeeklyPlanAssembler,
  ) {}

  execute(command: { userId: string; week: string }): Promise<WeeklyPlanRead> {
    const { userId, week } = command;
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(userId, tx);
      const stored = await this.plans.findCurrent(
        { workspaceId, weekStart: week },
        tx,
      );
      return this.assembler.assemble(
        { caller: { userId, workspaceId }, weekStart: week, stored },
        tx,
      );
    });
  }
}
