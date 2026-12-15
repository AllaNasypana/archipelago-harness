import type { UnitOfWork } from '../../../common/unit-of-work.js';
import {
  assertWorkspaceResource,
  WorkspaceResourceNotFoundError,
  type CallerWorkspace,
} from '../../workspaces/contracts/index.js';
import { StaleContributionWriteError } from '../domain/errors.js';
import type { ContributionGate } from './contribution-gate.js';
import type { ContributionRepository } from './contribution-repository.js';
import type { ContributionView } from './create-contribution.js';

/** FR-024: changes date, duration and note of a Contribution; the Goal never changes (D-04-03). */
export class UpdateContribution {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly gate: ContributionGate,
    private readonly contributions: ContributionRepository,
  ) {}

  /**
   * Refusals follow D-04-30: load-check, then the gate (future date, both weeks, Project, Goal
   * archived, Goal Completed, then the date check; D-05-16, D-05-26), then the write conditional on
   * `version` and the stored date, so a stale write answers last (ADR-012).
   */
  execute(command: {
    userId: string;
    contributionId: string;
    date: string;
    durationMinutes: number;
    note: string | null;
    version: number;
  }): Promise<ContributionView> {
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

      return this.gate.run(
        {
          caller,
          goalId,
          date: command.date,
          weekDates: [expectedDate, command.date],
          goalState: 'existing',
        },
        async (goal) => {
          const row = await this.contributions.update(
            {
              id: command.contributionId,
              workspaceId,
              version: command.version,
              expectedDate,
              date: command.date,
              durationMinutes: command.durationMinutes,
              note: command.note,
            },
            tx,
          );
          if (row) return { ...row, projectId: goal.projectId };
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
