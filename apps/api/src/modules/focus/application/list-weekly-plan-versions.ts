import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import type {
  WeeklyPlanAssembler,
  WeeklyPlanVersionsRead,
} from './weekly-plan-assembler.js';
import type { WeeklyPlanRepository } from './weekly-plan-repository.js';

/** Every version of a week's plan, newest first (BR-020, D-06-20); writes nothing. */
export class ListWeeklyPlanVersions {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly plans: WeeklyPlanRepository,
    private readonly assembler: WeeklyPlanAssembler,
  ) {}

  execute(command: {
    userId: string;
    week: string;
  }): Promise<WeeklyPlanVersionsRead> {
    const { userId, week } = command;
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(userId, tx);
      const stored = await this.plans.findVersions(
        { workspaceId, weekStart: week },
        tx,
      );
      return this.assembler.assembleVersions(
        { caller: { userId, workspaceId }, weekStart: week, stored },
        tx,
      );
    });
  }
}
