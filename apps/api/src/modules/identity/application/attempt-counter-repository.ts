import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { CounterState } from '../domain/attempt-counter.js';
import type { ThrottleScope } from '../domain/throttle-policy.js';

export interface CounterKey {
  policy: string;
  scope: ThrottleScope;
  keyHash: string;
}

export type StoredCounter = { id: string } & CounterState;

export abstract class AttemptCounterRepository {
  /** Locks the row for the key, creating it from `fresh` when it is missing. */
  abstract lockOrCreate(
    key: CounterKey,
    fresh: CounterState,
    tx: TransactionContext,
  ): Promise<StoredCounter>;

  abstract lockById(
    id: string,
    tx: TransactionContext,
  ): Promise<StoredCounter | null>;

  abstract save(
    id: string,
    state: CounterState,
    tx: TransactionContext,
  ): Promise<void>;

  abstract deleteByKey(key: CounterKey, tx: TransactionContext): Promise<void>;

  /** Removes up to `limit` rows of `policy` with `expiresAt <= now`; returns how many. */
  abstract deleteExpired(
    policy: string,
    now: Date,
    limit: number,
    tx: TransactionContext,
  ): Promise<number>;
}
