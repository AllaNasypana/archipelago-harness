import { Module } from '@nestjs/common';
import { provide } from '../../common/provide.js';
import { UnitOfWork } from '../../common/unit-of-work.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { AnalyticsModule } from '../analytics/analytics.module.js';
import { WeekAttention } from '../analytics/contracts/index.js';
import { GoalReferences } from '../goals/contracts/index.js';
import { GoalsModule } from '../goals/goals.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { WeekCalendar, WeekStatus } from '../weeks/contracts/index.js';
import { WeeksModule } from '../weeks/weeks.module.js';
import { CallerWorkspace } from '../workspaces/contracts/index.js';
import { WorkspacesModule } from '../workspaces/workspaces.module.js';
import { GetWeekReview } from './application/get-week-review.js';
import { ListPastWeeks } from './application/list-past-weeks.js';
import { ReviewableWeek } from './application/reviewable-week.js';
import { ReflectionsController } from './presentation/reflections.controller.js';

@Module({
  imports: [
    DatabaseModule,
    IdentityModule,
    WorkspacesModule,
    WeeksModule,
    AnalyticsModule,
    GoalsModule,
  ],
  controllers: [ReflectionsController],
  providers: [
    provide(ListPastWeeks, [
      UnitOfWork,
      CallerWorkspace,
      WeekCalendar,
      WeekStatus,
    ]),
    provide(ReviewableWeek, [WeekCalendar]),
    provide(GetWeekReview, [
      UnitOfWork,
      CallerWorkspace,
      ReviewableWeek,
      WeekStatus,
      WeekAttention,
      GoalReferences,
      WeekCalendar,
    ]),
  ],
})
export class ReflectionsModule {}
