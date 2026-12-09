import type { Page } from '../../../common/page.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import type { GoalReferences } from '../../goals/contracts/index.js';
import type { WeekCalendar, WeekStatus } from '../../weeks/contracts/index.js';
import type { CallerWorkspace } from '../../workspaces/contracts/index.js';
import {
  formatContributionCursor,
  type ContributionCursor,
} from './contribution-cursor.js';
import type { ContributionRepository } from './contribution-repository.js';

export interface ContributionListItem {
  id: string;
  date: string;
  durationMinutes: number;
  note: string | null;
  version: number;
  goal: { id: string; name: string; archived: boolean };
  project: { id: string; name: string; archived: boolean };
  weekFinalized: boolean;
}

/** FR-023: one page of the caller's Contributions; reads one row beyond `limit` (ADR-013). */
export class ListContributions {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly callerWorkspace: CallerWorkspace,
    private readonly contributions: ContributionRepository,
    private readonly goals: GoalReferences,
    private readonly calendar: WeekCalendar,
    private readonly weekStatus: WeekStatus,
  ) {}

  execute(command: {
    userId: string;
    from: string | null;
    to: string | null;
    projectId: string | null;
    goalId: string | null;
    limit: number;
    after: ContributionCursor | null;
  }): Promise<Page<ContributionListItem>> {
    return this.unitOfWork.run(async (tx) => {
      const { workspaceId } = await this.callerWorkspace.of(command.userId, tx);
      const caller = { userId: command.userId, workspaceId };
      const empty = { items: [], nextCursor: null };

      let { from, to } = command;
      if (from === null && to === null) {
        const week = await this.calendar.currentWeek(workspaceId, tx);
        from = week.weekStart;
        to = week.weekEnd;
      }

      let goalIds: string[] | null = null;
      if (command.projectId !== null) {
        const ofProject = await this.goals.idsOfProject(
          { projectId: command.projectId, caller },
          tx,
        );
        goalIds =
          command.goalId === null
            ? ofProject
            : ofProject.filter((id) => id === command.goalId);
      } else if (command.goalId !== null) {
        goalIds = [command.goalId];
      }
      if (goalIds?.length === 0) return empty;

      const rows = await this.contributions.list(
        {
          workspaceId,
          from,
          to,
          goalIds,
          after: command.after,
          take: command.limit + 1,
        },
        tx,
      );
      const kept = rows.slice(0, command.limit);
      const last = kept.at(-1);
      if (!last) return empty;

      const goals = await this.goals.summariesOf(
        { goalIds: [...new Set(kept.map((row) => row.goalId))], caller },
        tx,
      );
      const finalized = await this.weekStatus.finalizedOf(
        { workspaceId, dates: [...new Set(kept.map((row) => row.date))] },
        tx,
      );
      return {
        items: kept.map((row) => {
          const { project, ...goal } = goals.get(row.goalId)!;
          return {
            id: row.id,
            date: row.date,
            durationMinutes: row.durationMinutes,
            note: row.note,
            version: row.version,
            goal,
            project,
            weekFinalized: finalized.has(row.date),
          };
        }),
        nextCursor:
          rows.length > command.limit ? formatContributionCursor(last) : null,
      };
    });
  }
}
