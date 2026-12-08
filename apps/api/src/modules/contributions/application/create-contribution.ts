import type { UnitOfWork } from '../../../common/unit-of-work.js';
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
  ) {}

  execute(command: {
    userId: string;
    goalId: string;
    date: string;
    durationMinutes: number;
    note: string | null;
    requestId: string;
  }): Promise<ContributionView> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      return this.gate.run(
        {
          caller: { userId: command.userId, workspaceId },
          goalId: command.goalId,
          date: command.date,
          weekDates: [command.date],
          goalState: 'new',
        },
        async (goal) => {
          const stored = await this.contributions.create(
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
          return { ...stored, projectId: goal.projectId };
        },
        tx,
      );
    });
  }
}
