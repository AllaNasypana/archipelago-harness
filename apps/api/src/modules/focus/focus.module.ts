import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../../common/clock.js';
import { provide } from '../../common/provide.js';
import { UnitOfWork } from '../../common/unit-of-work.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { GoalReferences } from '../goals/contracts/index.js';
import { GoalsModule } from '../goals/goals.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import {
  WeekCalendar,
  WeekLock,
  WeekStatus,
} from '../weeks/contracts/index.js';
import { WeeksModule } from '../weeks/weeks.module.js';
import { CallerWorkspace } from '../workspaces/contracts/index.js';
import { WorkspacesModule } from '../workspaces/workspaces.module.js';
import { AffectedWeeks } from './application/affected-weeks.js';
import { ConfirmFirstPlan } from './application/confirm-first-plan.js';
import { GetCarryForward } from './application/get-carry-forward.js';
import { GetExpectedAttention } from './application/get-expected-attention.js';
import { GetGoalArchiveImpact } from './application/get-goal-archive-impact.js';
import { GetGoalCompletionImpact } from './application/get-goal-completion-impact.js';
import { GetProjectArchiveImpact } from './application/get-project-archive-impact.js';
import { GetWeekPlanningState } from './application/get-week-planning-state.js';
import { GetWeeklyPlan } from './application/get-weekly-plan.js';
import { ListEligibleGoals } from './application/list-eligible-goals.js';
import { ListWeeklyPlanVersions } from './application/list-weekly-plan-versions.js';
import { PlanBaselines } from './application/plan-baselines.js';
import { PlanningRange } from './application/planning-range.js';
import { SavePlanChanges } from './application/save-plan-changes.js';
import { WeeklyPlanAssembler } from './application/weekly-plan-assembler.js';
import { WeeklyPlanRepository } from './application/weekly-plan-repository.js';
import { PrismaWeeklyPlanRepository } from './infrastructure/prisma-weekly-plan-repository.js';
import { FocusController } from './presentation/focus.controller.js';

@Module({
  imports: [
    DatabaseModule,
    IdentityModule,
    WorkspacesModule,
    WeeksModule,
    GoalsModule,
  ],
  controllers: [FocusController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    { provide: WeeklyPlanRepository, useClass: PrismaWeeklyPlanRepository },
    provide(ConfirmFirstPlan, [
      UnitOfWork,
      CallerWorkspace,
      GoalReferences,
      WeekLock,
      WeeklyPlanRepository,
      Clock,
      WeeklyPlanAssembler,
      WeekCalendar,
      PlanningRange,
    ]),
    provide(SavePlanChanges, [
      UnitOfWork,
      CallerWorkspace,
      GoalReferences,
      WeekLock,
      WeeklyPlanRepository,
      Clock,
      WeeklyPlanAssembler,
      WeekCalendar,
      PlanningRange,
    ]),
    provide(WeeklyPlanAssembler, [WeekCalendar, GoalReferences]),
    provide(GetWeeklyPlan, [
      UnitOfWork,
      CallerWorkspace,
      WeeklyPlanRepository,
      WeeklyPlanAssembler,
    ]),
    provide(ListWeeklyPlanVersions, [
      UnitOfWork,
      CallerWorkspace,
      WeeklyPlanRepository,
      WeeklyPlanAssembler,
    ]),
    provide(GetCarryForward, [
      UnitOfWork,
      CallerWorkspace,
      WeekCalendar,
      PlanningRange,
      WeeklyPlanRepository,
      WeeklyPlanAssembler,
    ]),
    provide(ListEligibleGoals, [UnitOfWork, CallerWorkspace, GoalReferences]),
    provide(GetExpectedAttention, [
      UnitOfWork,
      CallerWorkspace,
      GoalReferences,
    ]),
    provide(AffectedWeeks, [
      WeekCalendar,
      GoalReferences,
      WeeklyPlanRepository,
      PlanningRange,
    ]),
    provide(GetProjectArchiveImpact, [
      UnitOfWork,
      CallerWorkspace,
      GoalReferences,
      AffectedWeeks,
    ]),
    provide(GetGoalArchiveImpact, [
      UnitOfWork,
      CallerWorkspace,
      GoalReferences,
      AffectedWeeks,
    ]),
    provide(GetGoalCompletionImpact, [
      UnitOfWork,
      CallerWorkspace,
      GoalReferences,
      AffectedWeeks,
      Clock,
    ]),
    provide(PlanBaselines, [WeeklyPlanRepository]),
    provide(PlanningRange, [WeekCalendar]),
    provide(GetWeekPlanningState, [
      UnitOfWork,
      CallerWorkspace,
      WeekCalendar,
      WeekStatus,
      PlanningRange,
    ]),
  ],
  exports: [PlanBaselines],
})
export class FocusModule {}
