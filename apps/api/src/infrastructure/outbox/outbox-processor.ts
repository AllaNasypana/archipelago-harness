import { Inject, Injectable, Logger } from '@nestjs/common';
import { Clock } from '../../common/clock.js';
import type { OutboxEvent } from '../../common/outbox.js';
import {
  type TransactionContext,
  UnitOfWork,
} from '../../common/unit-of-work.js';
import { describeError, lastErrorOf } from '../../common/error-description.js';
import {
  OutboxHandlerRegistry,
  OutboxNoHandlerError,
} from './outbox-handler-registry.js';
import {
  type ClaimedEvent,
  claimDue,
  recordDelivered,
  recordFailed,
  recordRetry,
} from './outbox-records.js';
import {
  OUTBOX_SETTINGS,
  type OutboxSettings,
  retryDelayMs,
} from './outbox-settings.js';

/** Logged fields are identifiers only (ADR-007); an `Error` is never passed to the logger. */
const fieldsOf = (event: { id: string; type: string; attempts: number }) => ({
  eventId: event.id,
  eventType: event.type,
  attempt: event.attempts,
});

@Injectable()
export class OutboxProcessor {
  private readonly logger = new Logger(OutboxProcessor.name);

  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly registry: OutboxHandlerRegistry,
    private readonly clock: Clock,
    @Inject(OUTBOX_SETTINGS) private readonly settings: OutboxSettings,
  ) {}

  /** One pass: claim due events in a short transaction, then run their handlers outside any. */
  async processDueEvents(): Promise<void> {
    const { failed, claimed } = await this.unitOfWork.run((tx) =>
      claimDue(tx, this.clock.now(), this.settings),
    );

    for (const event of failed) {
      this.logger.error('outbox event failed permanently', {
        ...fieldsOf(event),
        errorClass: 'OutboxClaimExpiredError',
        errorCode: 'OUTBOX_CLAIM_EXPIRED',
      });
    }
    for (const event of claimed) {
      if (event.previousStatus === 'PROCESSING') {
        this.logger.warn('outbox claim expired', {
          ...fieldsOf({ ...event, attempts: event.attempts - 1 }),
          errorClass: 'OutboxClaimExpiredError',
          errorCode: 'OUTBOX_CLAIM_EXPIRED',
        });
      }
    }

    await Promise.allSettled(claimed.map((event) => this.deliver(event)));
  }

  private async deliver(event: ClaimedEvent): Promise<void> {
    try {
      const handler = this.registry.find(event.type);
      if (!handler) throw new OutboxNoHandlerError();
      await handler.handle(toOutboxEvent(event));
    } catch (error) {
      await this.recordFailure(event, error);
      return;
    }
    await this.recordOutcome(event, (tx) =>
      recordDelivered(tx, event.id, event.attempts),
    );
  }

  private async recordFailure(
    event: ClaimedEvent,
    error: unknown,
  ): Promise<void> {
    const description = describeError(error);
    const lastError = lastErrorOf(description);
    const permanent = event.attempts >= this.settings.maxAttempts;

    const recorded = await this.recordOutcome(event, (tx) =>
      permanent
        ? recordFailed(tx, event.id, event.attempts, lastError)
        : recordRetry(
            tx,
            event.id,
            event.attempts,
            new Date(
              this.clock.now().getTime() +
                retryDelayMs(this.settings, event.attempts),
            ),
            lastError,
          ),
    );
    if (!recorded) return;

    const fields = { ...fieldsOf(event), ...description };
    if (permanent) this.logger.error('outbox event failed permanently', fields);
    else this.logger.warn('outbox event delivery failed', fields);
  }

  /** Returns whether the outcome was recorded; a failed write is logged once and left to expiry. */
  private async recordOutcome(
    event: ClaimedEvent,
    write: (tx: TransactionContext) => Promise<boolean>,
  ): Promise<boolean> {
    try {
      return await this.unitOfWork.run(write);
    } catch (error) {
      this.logger.warn('outbox processing failed', {
        ...fieldsOf(event),
        ...describeError(error),
      });
      return false;
    }
  }
}

function toOutboxEvent(event: ClaimedEvent): OutboxEvent {
  return {
    id: event.id,
    type: event.type,
    ids: event.ids,
    locale: event.locale,
    attempt: event.attempts,
  };
}
