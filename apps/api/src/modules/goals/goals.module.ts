import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../../common/clock.js';
import { provide } from '../../common/provide.js';
import { UnitOfWork } from '../../common/unit-of-work.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { ProjectReferences } from '../projects/contracts/index.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { CallerWorkspace } from '../workspaces/contracts/index.js';
import {
  WeekCalendar,
  WeekLock,
  WeekStatus,
} from '../weeks/contracts/index.js';
import { WeeksModule } from '../weeks/weeks.module.js';
import { WorkspacesModule } from '../workspaces/workspaces.module.js';
import { ArchiveGoal } from './application/archive-goal.js';
import { CompleteGoal } from './application/complete-goal.js';
import { GoalArchiving } from './application/goal-archiving.js';
import { CountGoalsByProject } from './application/count-goals-by-project.js';
import { CreateGoal } from './application/create-goal.js';
import { GetGoal } from './application/get-goal.js';
import { GoalReferences } from './application/goal-references.js';
import { GoalRepository } from './application/goal-repository.js';
import { ListGoalProgressEvents } from './application/list-goal-progress-events.js';
import { ListGoals } from './application/list-goals.js';
import { ReopenGoal } from './application/reopen-goal.js';
import { RestoreGoal } from './application/restore-goal.js';
import { UpdateGoal } from './application/update-goal.js';
import { UpdateGoalProgress } from './application/update-goal-progress.js';
import { PrismaGoalRepository } from './infrastructure/prisma-goal-repository.js';
import { GoalsController } from './presentation/goals.controller.js';

@Module({
  imports: [
    DatabaseModule,
    IdentityModule,
    WorkspacesModule,
    ProjectsModule,
    WeeksModule,
  ],
  controllers: [GoalsController],
  providers: [
    { provide: GoalRepository, useClass: PrismaGoalRepository },
    provide(CreateGoal, [
      UnitOfWork,
      CallerWorkspace,
      ProjectReferences,
      GoalRepository,
      WeekCalendar,
    ]),
    provide(GetGoal, [
      UnitOfWork,
      CallerWorkspace,
      GoalRepository,
      ProjectReferences,
      WeekCalendar,
    ]),
    provide(UpdateGoal, [
      UnitOfWork,
      CallerWorkspace,
      GoalRepository,
      ProjectReferences,
      WeekCalendar,
    ]),
    { provide: Clock, useClass: SystemClock },
    provide(ArchiveGoal, [
      UnitOfWork,
      CallerWorkspace,
      GoalRepository,
      ProjectReferences,
      Clock,
    ]),
    provide(RestoreGoal, [
      UnitOfWork,
      CallerWorkspace,
      GoalRepository,
      ProjectReferences,
      Clock,
    ]),
    provide(CompleteGoal, [
      UnitOfWork,
      CallerWorkspace,
      GoalRepository,
      ProjectReferences,
      Clock,
    ]),
    provide(ReopenGoal, [
      UnitOfWork,
      CallerWorkspace,
      GoalRepository,
      ProjectReferences,
      Clock,
    ]),
    provide(UpdateGoalProgress, [
      UnitOfWork,
      CallerWorkspace,
      GoalRepository,
      ProjectReferences,
      WeekCalendar,
      WeekLock,
      Clock,
    ]),
    provide(GoalReferences, [GoalRepository, ProjectReferences, WeekCalendar]),
    provide(GoalArchiving, [GoalRepository]),
    provide(CountGoalsByProject, [UnitOfWork, CallerWorkspace, GoalRepository]),
    provide(ListGoalProgressEvents, [
      UnitOfWork,
      CallerWorkspace,
      GoalRepository,
      WeekCalendar,
      WeekStatus,
    ]),
    provide(ListGoals, [
      UnitOfWork,
      CallerWorkspace,
      GoalRepository,
      ProjectReferences,
    ]),
  ],
  exports: [GoalReferences, GoalArchiving],
})
export class GoalsModule {}
