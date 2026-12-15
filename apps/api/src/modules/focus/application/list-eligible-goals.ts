import type { Page } from '../../../common/page.js';
import type { Priority } from '../../../common/priority.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type {
  EligibleGoal,
  GoalReferences,
} from '../../goals/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { formatEligibleGoalCursor } from './eligible-goal-cursor.js';

/**
 * One page of the Goals that can newly join a plan (BR-022); reads one row beyond `limit`
 * (ADR-013).
 */
export class ListEligibleGoals {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly goalReferences: GoalReferences,
  ) {}

  execute(command: {
    userId: string;
    limit: number;
    after: { priority: Priority; name: string; id: string } | null;
  }): Promise<Page<EligibleGoal>> {
    const { userId, limit, after } = command;
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(userId, tx);
      const rows = await this.goalReferences.eligibleForPlan(
        { caller: { userId, workspaceId }, take: limit + 1, after },
        tx,
      );
      const items = rows.slice(0, limit);
      const last = items.at(-1);
      return {
        items,
        nextCursor:
          last && rows.length > limit ? formatEligibleGoalCursor(last) : null,
      };
    });
  }
}
