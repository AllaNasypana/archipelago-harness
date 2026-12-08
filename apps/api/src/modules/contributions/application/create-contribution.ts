import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import type { ContributionGate } from './contribution-gate.js';
import type {
  ContributionRepository,
  StoredContribution,
} from './contribution-repository.js';

export type ContributionView = StoredContribution & { projectId: string };

/** FR-022, BR-012: records minutes on a Goal and day; one transaction holds the week and Goal locks (D-04-12). */
export class CreateContribution {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly gate: ContributionGate,
    private readonly contributions: ContributionRepository,
    private readonly goalReferences: GoalReferences,
  ) {}

  /**
   * A `requestId` already stored in the Workspace answers that Contribution before any refusal
   * (ADR-016 §3, D-04-24); the values of the repeat are never compared.
   */
  execute(command: {
    userId: string;
    goalId: string;
    date: string;
    durationMinutes: number;
    note: string | null;
    requestId: string;
  }): Promise<{ contribution: ContributionView; created: boolean }> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const caller = { userId: command.userId, workspaceId };
      const stored = (): Promise<StoredContribution | null> =>
        this.contributions.findByRequestId(workspaceId, command.requestId, tx);
      const repeated = async (row: StoredContribution) => {
        const { projectId } = await this.goalReferences.refOf(
          { goalId: row.goalId, caller },
          tx,
        );
        return {
          contribution: { ...row, projectId },
          created: false,
        };
      };

      const existing = await stored();
      if (existing) return repeated(existing);

      const inserted = await this.gate.run(
        {
          caller,
          goalId: command.goalId,
          date: command.date,
          weekDates: [command.date],
          goalState: 'new',
        },
        async (goal) => {
          const row = await this.contributions.create(
            {
              workspaceId,
              goalId: goal.goalId,
              date: command.date,
              durationMinutes: command.durationMinutes,
              note: command.note,
              requestId: command.requestId,
            },
            tx,
          );
          return row && { ...row, projectId: goal.projectId };
        },
        tx,
      );
      if (inserted) return { contribution: inserted, created: true };

      const winner = await stored();
      if (!winner) {
        throw new Error('Contribution request key is taken but not found');
      }
      return repeated(winner);
    });
  }
}
