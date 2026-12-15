import type { UnitOfWork } from '../../../common/unit-of-work.js';
import {
  assertWorkspaceResource,
  WorkspaceResourceNotFoundError,
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import { StaleContributionWriteError } from '../domain/errors.js';
import type { ContributionGate } from './contribution-gate.js';
import type { ContributionRepository } from './contribution-repository.js';

/**
 * FR-025: hard-deletes a Contribution; an archived or Completed Goal blocks it (D-04-31, D-05-16).
 */
export class DeleteContribution {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly gate: ContributionGate,
    private readonly contributions: ContributionRepository,
  ) {}

  /** Refusals: load-check, then the gate on the stored week, then the delete conditional on the stored date. */
  execute(command: { userId: string; contributionId: string }): Promise<void> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const caller = { userId: command.userId, workspaceId };
      const stored = await this.contributions.findById(
        command.contributionId,
        tx,
      );
      assertWorkspaceResource({
        resourceType: 'contribution',
        resource: stored && {
          id: stored.id,
          ownerWorkspaceId: stored.workspaceId,
        },
        caller,
      });
      const { goalId, date: expectedDate } = stored!;

      await this.gate.run(
        {
          caller,
          goalId,
          date: null,
          weekDates: [expectedDate],
          goalState: 'existing',
        },
        async () => {
          const removed = await this.contributions.delete(
            { id: command.contributionId, workspaceId, expectedDate },
            tx,
          );
          if (removed) return;
          const current = await this.contributions.findById(
            command.contributionId,
            tx,
          );
          if (!current)
            throw new WorkspaceResourceNotFoundError('contribution');
          throw new StaleContributionWriteError();
        },
        tx,
      );
    });
  }
}
