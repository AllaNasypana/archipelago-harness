import type { TransactionContext } from '../../../common/unit-of-work.js';
import type {
  PlanGoal,
  StoredPlanVersion,
  WeeklyPlanRepository,
} from './weekly-plan-repository.js';

export type PlanBaseline = { number: number; goals: PlanGoal[] };

const baselineOf = ({ number, goals }: StoredPlanVersion): PlanBaseline => ({
  number,
  goals,
});

/** The Original and the Current version of a week's plan, Goals in the plan order (BR-020). */
export class PlanBaselines {
  constructor(private readonly plans: WeeklyPlanRepository) {}

  async of(
    query: { workspaceId: string; weekStart: string },
    tx: TransactionContext,
  ): Promise<{ original: PlanBaseline; current: PlanBaseline } | null> {
    const history = await this.plans.findVersions(query, tx);
    if (history === null) return null;
    const original = history.versions.find((item) => item.number === 1);
    const current = history.versions.find(
      (item) => item.number === history.version,
    );
    if (!original || !current) {
      throw new Error(`Plan of ${query.weekStart} lacks version 1 or current`);
    }
    return { original: baselineOf(original), current: baselineOf(current) };
  }
}
