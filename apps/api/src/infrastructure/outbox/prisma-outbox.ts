import { Injectable } from '@nestjs/common';
import { Clock } from '../../common/clock.js';
import { type NewOutboxEvent, Outbox } from '../../common/outbox.js';
import type { TransactionContext } from '../../common/unit-of-work.js';
import { prismaClientOf } from '../database/prisma-unit-of-work.js';
import {
  assertValidOutboxEvent,
  normalizeLocale,
} from './outbox-event-rules.js';

/** Inserts in the caller's transaction, so the caller's rollback removes the event. */
@Injectable()
export class PrismaOutbox extends Outbox {
  constructor(private readonly clock: Clock) {
    super();
  }

  async enqueue(event: NewOutboxEvent, tx: TransactionContext): Promise<void> {
    assertValidOutboxEvent(event);
    await prismaClientOf(tx).outboxRecord.create({
      data: {
        type: event.type,
        ids: event.ids,
        locale: normalizeLocale(event.locale),
        nextAttemptAt: this.clock.now(),
      },
    });
  }
}
