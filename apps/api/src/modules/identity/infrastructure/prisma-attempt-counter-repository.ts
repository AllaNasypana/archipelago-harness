import { Injectable } from '@nestjs/common';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  AttemptCounterRepository,
  type CounterKey,
  type StoredCounter,
} from '../application/attempt-counter-repository.js';
import type { CounterState } from '../domain/attempt-counter.js';

interface CounterRow {
  id: string;
  failure_count: number;
  last_failure_at: Date;
  wait_until: Date;
  expires_at: Date;
}

const toStored = (row: CounterRow): StoredCounter => ({
  id: row.id,
  failureCount: row.failure_count,
  lastFailureAt: row.last_failure_at,
  waitUntil: row.wait_until,
  expiresAt: row.expires_at,
});

/**
 * Raw SQL where row locks matter: each guarantee depends on one statement. Every time comes from
 * the caller, never from SQL `now()` (ADR-006).
 */
@Injectable()
export class PrismaAttemptCounterRepository extends AttemptCounterRepository {
  /** The no-op `DO UPDATE` makes `RETURNING` work for an existing row and takes its lock. */
  async lockOrCreate(
    { policy, scope, keyHash }: CounterKey,
    fresh: CounterState,
    tx: TransactionContext,
  ): Promise<StoredCounter> {
    const rows = await prismaClientOf(tx).$queryRaw<CounterRow[]>`
      INSERT INTO app.throttle_counters
        (policy, scope, key_hash, failure_count, last_failure_at, wait_until, expires_at)
      VALUES (${policy}, ${scope}, ${keyHash}, ${fresh.failureCount},
        ${fresh.lastFailureAt}, ${fresh.waitUntil}, ${fresh.expiresAt})
      ON CONFLICT (policy, scope, key_hash) DO UPDATE SET policy = EXCLUDED.policy
      RETURNING id::text, failure_count, last_failure_at, wait_until, expires_at`;
    return toStored(rows[0]!);
  }

  async lockById(
    id: string,
    tx: TransactionContext,
  ): Promise<StoredCounter | null> {
    const rows = await prismaClientOf(tx).$queryRaw<CounterRow[]>`
      SELECT id::text, failure_count, last_failure_at, wait_until, expires_at
      FROM app.throttle_counters
      WHERE id = ${id}::uuid
      FOR UPDATE`;
    return rows[0] ? toStored(rows[0]) : null;
  }

  async save(
    id: string,
    state: CounterState,
    tx: TransactionContext,
  ): Promise<void> {
    await prismaClientOf(tx).$executeRaw`
      UPDATE app.throttle_counters
      SET failure_count = ${state.failureCount},
          last_failure_at = ${state.lastFailureAt},
          wait_until = ${state.waitUntil},
          expires_at = ${state.expiresAt}
      WHERE id = ${id}::uuid`;
  }

  async deleteByKey(
    { policy, scope, keyHash }: CounterKey,
    tx: TransactionContext,
  ): Promise<void> {
    await prismaClientOf(tx).$executeRaw`
      DELETE FROM app.throttle_counters
      WHERE policy = ${policy} AND scope = ${scope} AND key_hash = ${keyHash}`;
  }

  /**
   * `SKIP LOCKED` keeps cleanup from waiting for, or deadlocking with, a reservation. The CTE is
   * `MATERIALIZED` so the batch is selected once: an `IN (subquery)` can be re-run under some
   * plans and delete more than `limit` rows (D-03-49).
   */
  deleteExpired(
    policy: string,
    now: Date,
    limit: number,
    tx: TransactionContext,
  ): Promise<number> {
    return prismaClientOf(tx).$executeRaw`
      WITH due AS MATERIALIZED (
        SELECT id FROM app.throttle_counters
        WHERE policy = ${policy} AND expires_at <= ${now}
        ORDER BY expires_at
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED)
      DELETE FROM app.throttle_counters t
      USING due
      WHERE t.id = due.id`;
  }
}
