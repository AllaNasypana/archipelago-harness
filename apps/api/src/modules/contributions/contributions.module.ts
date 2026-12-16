import { Module } from '@nestjs/common';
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
import { ContributionGate } from './application/contribution-gate.js';
import { ContributionMinutes } from './application/contribution-minutes.js';
import { ContributionRepository } from './application/contribution-repository.js';
import { CreateContribution } from './application/create-contribution.js';
import { DeleteContribution } from './application/delete-contribution.js';
import { GetContributionTotal } from './application/get-contribution-total.js';
import { ListContributions } from './application/list-contributions.js';
import { UpdateContribution } from './application/update-contribution.js';
import { PrismaContributionRepository } from './infrastructure/prisma-contribution-repository.js';
import { ContributionsController } from './presentation/contributions.controller.js';

/** Time spent on Goals (FR-022); uses `weeks` and `goals` only through their contracts. */
@Module({
  imports: [
    DatabaseModule,
    IdentityModule,
    WorkspacesModule,
    WeeksModule,
    GoalsModule,
  ],
  controllers: [ContributionsController],
  providers: [
    { provide: ContributionRepository, useClass: PrismaContributionRepository },
    provide(ContributionMinutes, [ContributionRepository]),
    provide(ContributionGate, [WeekCalendar, WeekLock, GoalReferences]),
    provide(CreateContribution, [
      UnitOfWork,
      CallerWorkspace,
      ContributionGate,
      ContributionRepository,
      GoalReferences,
    ]),
    provide(GetContributionTotal, [
      UnitOfWork,
      CallerWorkspace,
      ContributionRepository,
      GoalReferences,
      WeekCalendar,
    ]),
    provide(UpdateContribution, [
      UnitOfWork,
      CallerWorkspace,
      ContributionGate,
      ContributionRepository,
    ]),
    provide(DeleteContribution, [
      UnitOfWork,
      CallerWorkspace,
      ContributionGate,
      ContributionRepository,
    ]),
    provide(ListContributions, [
      UnitOfWork,
      CallerWorkspace,
      ContributionRepository,
      GoalReferences,
      WeekCalendar,
      WeekStatus,
    ]),
  ],
  exports: [ContributionMinutes],
})
export class ContributionsModule {}
