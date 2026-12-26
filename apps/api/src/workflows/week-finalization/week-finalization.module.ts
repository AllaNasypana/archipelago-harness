import { Module } from '@nestjs/common';
import { provide } from '../../common/provide.js';
import { UnitOfWork } from '../../common/unit-of-work.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { IdentityModule } from '../../modules/identity/identity.module.js';
import {
  ReviewableWeek,
  WeekConfirmation,
} from '../../modules/reflections/contracts/index.js';
import { ReflectionsModule } from '../../modules/reflections/reflections.module.js';
import { WeekFinalization } from '../../modules/weeks/contracts/index.js';
import { WeeksModule } from '../../modules/weeks/weeks.module.js';
import { CallerWorkspace } from '../../modules/workspaces/contracts/index.js';
import { WorkspacesModule } from '../../modules/workspaces/workspaces.module.js';
import { FinalizeWeek } from './finalize-week.js';
import { WeekFinalizationController } from './week-finalization.controller.js';

/** Owns `POST /reflections/weeks/:week/finalize`: one Unit of Work across modules (ADR-014). */
@Module({
  imports: [
    DatabaseModule,
    IdentityModule,
    WorkspacesModule,
    WeeksModule,
    ReflectionsModule,
  ],
  controllers: [WeekFinalizationController],
  providers: [
    provide(FinalizeWeek, [
      UnitOfWork,
      CallerWorkspace,
      ReviewableWeek,
      WeekFinalization,
      WeekConfirmation,
    ]),
  ],
})
export class WeekFinalizationModule {}
