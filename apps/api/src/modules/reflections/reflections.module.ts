import { Module } from '@nestjs/common';
import { provide } from '../../common/provide.js';
import { UnitOfWork } from '../../common/unit-of-work.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { WeekCalendar, WeekStatus } from '../weeks/contracts/index.js';
import { WeeksModule } from '../weeks/weeks.module.js';
import { CallerWorkspace } from '../workspaces/contracts/index.js';
import { WorkspacesModule } from '../workspaces/workspaces.module.js';
import { ListPastWeeks } from './application/list-past-weeks.js';
import { ReflectionsController } from './presentation/reflections.controller.js';

@Module({
  imports: [DatabaseModule, IdentityModule, WorkspacesModule, WeeksModule],
  controllers: [ReflectionsController],
  providers: [
    provide(ListPastWeeks, [
      UnitOfWork,
      CallerWorkspace,
      WeekCalendar,
      WeekStatus,
    ]),
  ],
})
export class ReflectionsModule {}
