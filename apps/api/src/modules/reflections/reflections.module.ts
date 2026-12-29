import { Module } from '@nestjs/common';
import { provide } from '../../common/provide.js';
import { UnitOfWork } from '../../common/unit-of-work.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { AnalyticsModule } from '../analytics/analytics.module.js';
import { WeekAttention } from '../analytics/contracts/index.js';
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
import { GetWeekAnswers } from './application/get-week-answers.js';
import { GetWeekReview } from './application/get-week-review.js';
import { KeptGoalsRepository } from './application/kept-goals-repository.js';
import { ListPastWeeks } from './application/list-past-weeks.js';
import { ReflectionAnswersRepository } from './application/reflection-answers-repository.js';
import { ReviewableWeek } from './application/reviewable-week.js';
import { SaveWeekAnswers } from './application/save-week-answers.js';
import { WeekConfirmation } from './application/week-confirmation.js';
import { WeekReview } from './application/week-review.js';
import { PrismaKeptGoalsRepository } from './infrastructure/prisma-kept-goals-repository.js';
import { PrismaReflectionAnswersRepository } from './infrastructure/prisma-reflection-answers-repository.js';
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
    { provide: KeptGoalsRepository, useClass: PrismaKeptGoalsRepository },
    provide(WeekReview, [
      WeekAttention,
      GoalReferences,
      WeekCalendar,
      KeptGoalsRepository,
    ]),
    provide(GetWeekReview, [
      UnitOfWork,
      CallerWorkspace,
      ReviewableWeek,
      WeekStatus,
      WeekReview,
    ]),
    {
      provide: ReflectionAnswersRepository,
      useClass: PrismaReflectionAnswersRepository,
    },
    provide(WeekConfirmation, [
      WeekReview,
      ReflectionAnswersRepository,
      KeptGoalsRepository,
    ]),
    provide(GetWeekAnswers, [
      UnitOfWork,
      CallerWorkspace,
      ReviewableWeek,
      ReflectionAnswersRepository,
    ]),
    provide(SaveWeekAnswers, [
      UnitOfWork,
      CallerWorkspace,
      ReviewableWeek,
      WeekLock,
      ReflectionAnswersRepository,
    ]),
  ],
  exports: [ReviewableWeek, WeekConfirmation],
})
export class ReflectionsModule {}
