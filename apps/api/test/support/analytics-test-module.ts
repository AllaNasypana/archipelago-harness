import type { Clock } from '../../src/common/clock.js';
import { GetWeekAttention } from '../../src/modules/analytics/application/get-week-attention.js';
import { WeekAttention } from '../../src/modules/analytics/application/week-attention.js';
import { ContributionMinutes } from '../../src/modules/contributions/application/contribution-minutes.js';
import { ConfirmFirstPlan } from '../../src/modules/focus/application/confirm-first-plan.js';
import { PlanBaselines } from '../../src/modules/focus/application/plan-baselines.js';
import { PlanningRange } from '../../src/modules/focus/application/planning-range.js';
import { SavePlanChanges } from '../../src/modules/focus/application/save-plan-changes.js';
import { WeeklyPlanAssembler } from '../../src/modules/focus/application/weekly-plan-assembler.js';
import { PrismaWeeklyPlanRepository } from '../../src/modules/focus/infrastructure/prisma-weekly-plan-repository.js';
import { CallerWorkspace } from '../../src/modules/workspaces/application/caller-workspace.js';
import {
  compileContributionsTestModule,
  type ContributionsTestApp,
} from './contributions-test-module.js';

export interface AnalyticsTestApp extends ContributionsTestApp {
  plans: PrismaWeeklyPlanRepository;
  confirmFirstPlan: ConfirmFirstPlan;
  savePlanChanges: SavePlanChanges;
  contributionMinutes: ContributionMinutes;
  planBaselines: PlanBaselines;
  weekAttention: WeekAttention;
  getWeekAttention: GetWeekAttention;
}

/** The contributions pieces plus the plan write path and the analytics read, wired by hand. */
export async function compileAnalyticsTestModule(options: {
  clock: Clock;
}): Promise<AnalyticsTestApp> {
  const app = await compileContributionsTestModule(options);
  const clock = options.clock;
  const plans = new PrismaWeeklyPlanRepository();
  const parts = (): ConstructorParameters<typeof SavePlanChanges> => [
    app.unitOfWork,
    new CallerWorkspace(app.workspaces),
    app.goalReferences,
    app.weekLock,
    plans,
    clock,
    new WeeklyPlanAssembler(app.weekCalendar, app.goalReferences),
    app.weekCalendar,
    new PlanningRange(app.weekCalendar),
  ];
  const contributionMinutes = new ContributionMinutes(app.contributions);
  const planBaselines = new PlanBaselines(plans);
  const weekAttention = new WeekAttention(
    app.weekCalendar,
    contributionMinutes,
    planBaselines,
    app.goalReferences,
  );
  return {
    ...app,
    plans,
    confirmFirstPlan: new ConfirmFirstPlan(...parts()),
    savePlanChanges: new SavePlanChanges(...parts()),
    contributionMinutes,
    planBaselines,
    weekAttention,
    getWeekAttention: new GetWeekAttention(
      app.unitOfWork,
      new CallerWorkspace(app.workspaces),
      app.weekCalendar,
      weekAttention,
    ),
  };
}
