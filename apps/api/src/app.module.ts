import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './infrastructure/database/database.module.js';
import { EmailModule } from './infrastructure/email/email.module.js';
import { OutboxModule } from './infrastructure/outbox/outbox.module.js';
import { AnalyticsModule } from './modules/analytics/analytics.module.js';
import { ContributionsModule } from './modules/contributions/contributions.module.js';
import { IdentityModule } from './modules/identity/identity.module.js';
import { FocusModule } from './modules/focus/focus.module.js';
import { GoalsModule } from './modules/goals/goals.module.js';
import { ProjectsModule } from './modules/projects/projects.module.js';
import { ReflectionsModule } from './modules/reflections/reflections.module.js';
import { WeeksModule } from './modules/weeks/weeks.module.js';
import { ProjectArchivingModule } from './workflows/project-archiving/project-archiving.module.js';
import { RegistrationModule } from './workflows/registration/registration.module.js';
import { WeekFinalizationModule } from './workflows/week-finalization/week-finalization.module.js';

@Module({
  imports: [
    ConfigModule.forRoot(),
    DatabaseModule,
    EmailModule,
    OutboxModule,
    IdentityModule,
    ProjectsModule,
    GoalsModule,
    WeeksModule,
    FocusModule,
    ContributionsModule,
    AnalyticsModule,
    ReflectionsModule,
    RegistrationModule,
    ProjectArchivingModule,
    WeekFinalizationModule,
  ],
})
export class AppModule {}
