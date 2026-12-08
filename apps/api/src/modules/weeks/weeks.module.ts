import { Module } from '@nestjs/common';
import { Clock, SystemClock } from '../../common/clock.js';
import { provide } from '../../common/provide.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { TimeZoneHistoryRepository } from './application/time-zone-history-repository.js';
import { WeekCalendar } from './application/week-calendar.js';
import { WeekLock } from './application/week-lock.js';
import { WeekRepository } from './application/week-repository.js';
import { PrismaTimeZoneHistoryRepository } from './infrastructure/prisma-time-zone-history-repository.js';
import { PrismaWeekRepository } from './infrastructure/prisma-week-repository.js';

/** Timezone history per Workspace and "today" (ADR-014, first slice per D-03-03). */
@Module({
  imports: [DatabaseModule],
  providers: [
    { provide: Clock, useClass: SystemClock },
    {
      provide: TimeZoneHistoryRepository,
      useClass: PrismaTimeZoneHistoryRepository,
    },
    provide(WeekCalendar, [Clock, TimeZoneHistoryRepository]),
    { provide: WeekRepository, useClass: PrismaWeekRepository },
    provide(WeekLock, [WeekRepository]),
  ],
  exports: [WeekCalendar, WeekLock],
})
export class WeeksModule {}
