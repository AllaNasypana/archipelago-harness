import type { OutboxLocale } from '../../common/outbox.js';
import type { TransactionContext } from '../../common/unit-of-work.js';
import { prismaClientOf } from '../database/prisma-unit-of-work.js';
import type { OutboxSettings } from './outbox-settings.js';

export const CLAIM_EXPIRED_ERROR =
  'OutboxClaimExpiredError:OUTBOX_CLAIM_EXPIRED';

export interface ExpiredEvent {
  id: string;
  type: string;
  attempts: number;
}

export interface ClaimedEvent {
  id: string;
  type: string;
  ids: Record<string, string>;
  locale: OutboxLocale;
  attempts: number;
  previousStatus: 'PENDING' | 'PROCESSING';
}

export interface Claim {
  failed: ExpiredEvent[];
  claimed: ClaimedEvent[];
}

/**
 * Fails expired claims that are at the attempt limit, then claims the due events (lease). Row locks
 * skip rows another processor holds; Prisma's query API has no such lock. Time comes from the
 * caller, never from SQL `now()`, so tests control it (ADR-006).
 */
export async function claimDue(
  tx: TransactionContext,
  now: Date,
  settings: OutboxSettings,
): Promise<Claim> {
  const client = prismaClientOf(tx);
  const lockedUntil = new Date(now.getTime() + settings.claimExpiryMs);

  const failed = await client.$queryRaw<ExpiredEvent[]>`
    UPDATE app.outbox_events
    SET status = 'FAILED'::app.outbox_status, locked_until = NULL,
        last_error = ${CLAIM_EXPIRED_ERROR}, updated_at = now()
    WHERE id IN (
      SELECT id FROM app.outbox_events
      WHERE status = 'PROCESSING'::app.outbox_status
        AND locked_until <= ${now}::timestamptz AND attempts >= ${settings.maxAttempts}
      FOR UPDATE SKIP LOCKED)
    RETURNING id::text, type, attempts`;

  const claimed = await client.$queryRaw<ClaimedEvent[]>`
    WITH due AS (
      SELECT id, status AS previous_status FROM app.outbox_events
      WHERE (status = 'PENDING'::app.outbox_status AND next_attempt_at <= ${now}::timestamptz)
         OR (status = 'PROCESSING'::app.outbox_status AND locked_until <= ${now}::timestamptz
             AND attempts < ${settings.maxAttempts})
      ORDER BY next_attempt_at, id
      LIMIT ${settings.batchSize}
      FOR UPDATE SKIP LOCKED)
    UPDATE app.outbox_events e
    SET status = 'PROCESSING'::app.outbox_status, attempts = e.attempts + 1,
        locked_until = ${lockedUntil}::timestamptz,
        last_error = CASE WHEN due.previous_status = 'PROCESSING'::app.outbox_status
                          THEN ${CLAIM_EXPIRED_ERROR} ELSE e.last_error END,
        updated_at = now()
    FROM due
    WHERE e.id = due.id
    RETURNING e.id::text AS id, e.type, e.ids, e.locale::text AS locale, e.attempts,
              due.previous_status::text AS "previousStatus"`;

  return { failed, claimed };
}

/** The outcome writes are fenced on the claim they belong to: a taken-over event is left alone. */
const claimOf = (id: string, attempts: number) =>
  ({ id, status: 'PROCESSING', attempts }) as const;

export async function recordDelivered(
  tx: TransactionContext,
  id: string,
  attempts: number,
): Promise<boolean> {
  const { count } = await prismaClientOf(tx).outboxRecord.updateMany({
    where: claimOf(id, attempts),
    data: { status: 'DELIVERED', lockedUntil: null },
  });
  return count === 1;
}

export async function recordRetry(
  tx: TransactionContext,
  id: string,
  attempts: number,
  nextAttemptAt: Date,
  lastError: string,
): Promise<boolean> {
  const { count } = await prismaClientOf(tx).outboxRecord.updateMany({
    where: claimOf(id, attempts),
    data: { status: 'PENDING', nextAttemptAt, lockedUntil: null, lastError },
  });
  return count === 1;
}

export async function recordFailed(
  tx: TransactionContext,
  id: string,
  attempts: number,
  lastError: string,
): Promise<boolean> {
  const { count } = await prismaClientOf(tx).outboxRecord.updateMany({
    where: claimOf(id, attempts),
    data: { status: 'FAILED', lockedUntil: null, lastError },
  });
  return count === 1;
}
