// Contract (US-00-02-api): no Prisma or NestJS imports (AGENTS.md §3.6, §3.8).
import type { TransactionContext } from './unit-of-work.js';

export type OutboxLocale = 'en' | 'uk';

export interface NewOutboxEvent {
  type: string;
  ids: Record<string, string>;
  locale?: string;
}

/** Writes in the caller's transaction; never opens its own. */
export abstract class Outbox {
  abstract enqueue(
    event: NewOutboxEvent,
    tx: TransactionContext,
  ): Promise<void>;
}

export interface OutboxEvent {
  id: string;
  type: string;
  ids: Record<string, string>;
  locale: OutboxLocale;
  attempt: number;
}

/** Resolving means delivered; throwing is a failed attempt. */
export abstract class OutboxHandler {
  abstract readonly type: string;
  abstract handle(event: OutboxEvent): Promise<void>;
}

/** Its message names the failed rule, never the rejected value. */
export class InvalidOutboxEventError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidOutboxEventError';
  }
}
