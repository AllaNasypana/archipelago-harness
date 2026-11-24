import { Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { Clock, SystemClock } from '../../common/clock.js';
import { Outbox } from '../../common/outbox.js';
import { DatabaseModule } from '../database/database.module.js';
import { OutboxHandlerRegistry } from './outbox-handler-registry.js';
import { OutboxPoller } from './outbox-poller.js';
import { OutboxProcessor } from './outbox-processor.js';
import { DEFAULT_OUTBOX_SETTINGS, OUTBOX_SETTINGS } from './outbox-settings.js';
import { PrismaOutbox } from './prisma-outbox.js';

/** Exports only the `Outbox` port; handlers are discovered by their `OutboxHandler` base class. */
@Module({
  imports: [DatabaseModule, DiscoveryModule],
  providers: [
    { provide: Outbox, useClass: PrismaOutbox },
    { provide: Clock, useClass: SystemClock },
    { provide: OUTBOX_SETTINGS, useValue: DEFAULT_OUTBOX_SETTINGS },
    OutboxHandlerRegistry,
    OutboxProcessor,
    OutboxPoller,
  ],
  exports: [Outbox],
})
export class OutboxModule {}
