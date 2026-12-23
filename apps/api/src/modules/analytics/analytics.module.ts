import { Module } from '@nestjs/common';
import { provide } from '../../common/provide.js';
import { UnitOfWork } from '../../common/unit-of-work.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { ContributionMinutes } from '../contributions/contracts/index.js';
import { ContributionsModule } from '../contributions/contributions.module.js';
import { PlanBaselines } from '../focus/contracts/index.js';
import { FocusModule } from '../focus/focus.module.js';
import { GoalReferences } from '../goals/contracts/index.js';
import { GoalsModule } from '../goals/goals.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { WeekCalendar, WeekStatus } from '../weeks/contracts/index.js';
import { WeeksModule } from '../weeks/weeks.module.js';
import { CallerWorkspace } from '../workspaces/contracts/index.js';
import { WorkspacesModule } from '../workspaces/workspaces.module.js';
import { GetDashboard } from './application/get-dashboard.js';
import { GetWeekAttention } from './application/get-week-attention.js';
import { WeekAttention } from './application/week-attention.js';
import { AnalyticsController } from './presentation/analytics.controller.js';

/** The one calculation of Actual, Focus and Unplanned Attention (D-06-23); stores nothing. */
@Module({
  imports: [
    DatabaseModule,
    IdentityModule,
    WorkspacesModule,
    WeeksModule,
    GoalsModule,
    FocusModule,
    ContributionsModule,
  ],
  controllers: [AnalyticsController],
  providers: [
    provide(WeekAttention, [
      WeekCalendar,
      ContributionMinutes,
      PlanBaselines,
      GoalReferences,
    ]),
    provide(GetWeekAttention, [
      UnitOfWork,
      CallerWorkspace,
      WeekCalendar,
      WeekAttention,
    ]),
    provide(GetDashboard, [
      UnitOfWork,
      CallerWorkspace,
      WeekCalendar,
      WeekStatus,
      WeekAttention,
      GoalReferences,
      ContributionMinutes,
    ]),
  ],
  exports: [WeekAttention],
})
export class AnalyticsModule {}
