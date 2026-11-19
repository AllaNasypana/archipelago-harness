import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Clock, SystemClock } from '../../common/clock.js';
import { Outbox } from '../../common/outbox.js';
import { UnitOfWork } from '../../common/unit-of-work.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { OutboxModule } from '../../infrastructure/outbox/outbox.module.js';
import { AccountRegistration } from '../../modules/identity/contracts/index.js';
import { IdentityModule } from '../../modules/identity/identity.module.js';
import { PersonalWorkspaces } from '../../modules/workspaces/contracts/index.js';
import { WorkspacesModule } from '../../modules/workspaces/workspaces.module.js';
import { RegisterAccount } from './register-account.js';
import { RegistrationController } from './registration.controller.js';

/** Owns `POST /auth/register`: a workflow reaches modules only through their `contracts/`. */
@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    OutboxModule,
    IdentityModule,
    WorkspacesModule,
  ],
  controllers: [RegistrationController],
  providers: [
    { provide: Clock, useClass: SystemClock },
    {
      provide: RegisterAccount,
      inject: [
        UnitOfWork,
        Clock,
        AccountRegistration,
        PersonalWorkspaces,
        Outbox,
      ],
      useFactory: (...deps: ConstructorParameters<typeof RegisterAccount>) =>
        new RegisterAccount(...deps),
    },
  ],
})
export class RegistrationModule {}
