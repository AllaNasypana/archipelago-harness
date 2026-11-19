import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './infrastructure/database/database.module.js';
import { EmailModule } from './infrastructure/email/email.module.js';
import { OutboxModule } from './infrastructure/outbox/outbox.module.js';
import { IdentityModule } from './modules/identity/identity.module.js';
import { RegistrationModule } from './workflows/registration/registration.module.js';

@Module({
  imports: [
    ConfigModule.forRoot(),
    DatabaseModule,
    EmailModule,
    OutboxModule,
    IdentityModule,
    RegistrationModule,
  ],
})
export class AppModule {}
