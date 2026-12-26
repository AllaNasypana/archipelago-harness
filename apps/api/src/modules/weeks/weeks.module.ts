import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../../common/clock.js';
import { provide } from '../../common/provide.js';
import { UnitOfWork } from '../../common/unit-of-work.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { CallerWorkspace } from '../workspaces/contracts/index.js';
import { WorkspacesModule } from '../workspaces/workspaces.module.js';
import { GetToday } from './application/get-today.js';
import { GetWeekOfDate } from './application/get-week-of-date.js';
import { TimeZoneHistoryRepository } from './application/time-zone-history-repository.js';
import { WeekCalendar } from './application/week-calendar.js';
import { WeekFinalization } from './application/week-finalization.js';
import { WeekLock } from './application/week-lock.js';
import { WeekRepository } from './application/week-repository.js';
import { WeekStatus } from './application/week-status.js';
import { PrismaTimeZoneHistoryRepository } from './infrastructure/prisma-time-zone-history-repository.js';
import { PrismaWeekRepository } from './infrastructure/prisma-week-repository.js';
import { WeeksController } from './presentation/weeks.controller.js';

/** Timezone history per Workspace and "today" (ADR-014, first slice per D-03-03). */
@Module({
  imports: [DatabaseModule, IdentityModule, WorkspacesModule],
  controllers: [WeeksController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    {
      provide: TimeZoneHistoryRepository,
      useClass: PrismaTimeZoneHistoryRepository,
    },
    provide(WeekCalendar, [Clock, TimeZoneHistoryRepository]),
    { provide: WeekRepository, useClass: PrismaWeekRepository },
    provide(WeekLock, [WeekRepository]),
    provide(WeekStatus, [WeekRepository]),
    provide(WeekFinalization, [WeekRepository, Clock]),
    provide(GetToday, [UnitOfWork, CallerWorkspace, WeekCalendar]),
    provide(GetWeekOfDate, [UnitOfWork, CallerWorkspace, WeekCalendar]),
  ],
  exports: [WeekCalendar, WeekLock, WeekStatus, WeekFinalization],
})
export class WeeksModule {}
