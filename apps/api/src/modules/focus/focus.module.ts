import { Module } from '@nestjs/common';
import { provide } from '../../common/provide.js';
import { UnitOfWork } from '../../common/unit-of-work.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { WeekCalendar, WeekStatus } from '../weeks/contracts/index.js';
import { WeeksModule } from '../weeks/weeks.module.js';
import { CallerWorkspace } from '../workspaces/contracts/index.js';
import { WorkspacesModule } from '../workspaces/workspaces.module.js';
import { GetWeekPlanningState } from './application/get-week-planning-state.js';
import { PlanningRange } from './application/planning-range.js';
import { FocusController } from './presentation/focus.controller.js';

@Module({
  imports: [DatabaseModule, IdentityModule, WorkspacesModule, WeeksModule],
  controllers: [FocusController],
  providers: [
    provide(PlanningRange, [WeekCalendar]),
    provide(GetWeekPlanningState, [
      UnitOfWork,
      CallerWorkspace,
      WeekCalendar,
      WeekStatus,
      PlanningRange,
    ]),
  ],
})
export class FocusModule {}
