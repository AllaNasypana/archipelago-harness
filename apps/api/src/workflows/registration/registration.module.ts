import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Clock, SystemClock } from '../../common/clock.js';
import { Outbox } from '../../common/outbox.js';
import { provide } from '../../common/provide.js';
import { UnitOfWork } from '../../common/unit-of-work.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { OutboxModule } from '../../infrastructure/outbox/outbox.module.js';
import {
  AccountRegistration,
  GoogleSignIn,
} from '../../modules/identity/contracts/index.js';
import { IdentityModule } from '../../modules/identity/identity.module.js';
import { WeekCalendar } from '../../modules/weeks/contracts/index.js';
import { WeeksModule } from '../../modules/weeks/weeks.module.js';
import { PersonalWorkspaces } from '../../modules/workspaces/contracts/index.js';
import { WorkspacesModule } from '../../modules/workspaces/workspaces.module.js';
import { ContinueWithGoogle } from './continue-with-google.js';
import { GoogleSignInController } from './google-sign-in.controller.js';
import { RegisterAccount } from './register-account.js';
import { RegistrationController } from './registration.controller.js';

/** Owns `POST /auth/register` and `POST /auth/google/sign-in`: a workflow reaches modules only through their `contracts/`. */
@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    OutboxModule,
    IdentityModule,
    WorkspacesModule,
    WeeksModule,
  ],
  controllers: [RegistrationController, GoogleSignInController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    provide(RegisterAccount, [
      UnitOfWork,
      Clock,
      AccountRegistration,
      PersonalWorkspaces,
      WeekCalendar,
      Outbox,
    ]),
    provide(ContinueWithGoogle, [
      UnitOfWork,
      Clock,
      GoogleSignIn,
      PersonalWorkspaces,
      WeekCalendar,
      Outbox,
    ]),
  ],
})
export class RegistrationModule {}
