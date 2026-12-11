import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import type { WeekCalendar } from '../../weeks/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import { resolveContributionFilter } from './contribution-filter.js';
import type { ContributionRepository } from './contribution-repository.js';

export interface ContributionTotal {
  from: string | null;
  to: string | null;
  totalMinutes: number;
  count: number;
}

/** FR-023, BR-012: minutes and entries of every Contribution the filters match, not of one page. */
export class GetContributionTotal {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly contributions: ContributionRepository,
    private readonly goals: GoalReferences,
    private readonly calendar: WeekCalendar,
  ) {}

  execute(command: {
    userId: string;
    from: string | null;
    to: string | null;
    projectId: string | null;
    goalId: string | null;
    excludeId: string | null;
  }): Promise<ContributionTotal> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const { from, to, goalIds } = await resolveContributionFilter(
        { goals: this.goals, calendar: this.calendar },
        {
          workspaceId,
          caller: { userId: command.userId, workspaceId },
          tx,
          from: command.from,
          to: command.to,
          projectId: command.projectId,
          goalId: command.goalId,
        },
      );
      if (goalIds?.length === 0) {
        return { from, to, totalMinutes: 0, count: 0 };
      }
      const total = await this.contributions.total(
        { workspaceId, from, to, goalIds, excludeId: command.excludeId },
        tx,
      );
      return { from, to, ...total };
    });
  }
}
