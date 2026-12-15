import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { expectedAttentionOf } from '../domain/expected-attention.js';

/**
 * The recommended Expected Attention of the chosen Goals from their current priorities
 * (BR-023); reads only, stores nothing (D-06-15).
 */
export class GetExpectedAttention {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly goalReferences: GoalReferences,
  ) {}

  execute(command: {
    userId: string;
    goalIds: string[];
  }): Promise<{ goalId: string; expectedAttention: number }[]> {
    const { userId, goalIds } = command;
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(userId, tx);
      const caller = { userId, workspaceId };
      for (const goalId of goalIds) {
        await this.goalReferences.refOf({ goalId, caller }, tx);
      }
      const priorities = await this.goalReferences.prioritiesOf(
        { goalIds, caller },
        tx,
      );
      const percents = expectedAttentionOf(
        goalIds.map((goalId) => priorities.get(goalId)!),
      );
      return goalIds.map((goalId, index) => ({
        goalId,
        expectedAttention: percents[index]!,
      }));
    });
  }
}
