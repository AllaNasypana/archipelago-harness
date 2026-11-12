import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseModule } from './infrastructure/database/database.module.js';
import { EmailModule } from './infrastructure/email/email.module.js';
import { OutboxModule } from './infrastructure/outbox/outbox.module.js';

@Module({
  imports: [ConfigModule.forRoot(), DatabaseModule, EmailModule, OutboxModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
