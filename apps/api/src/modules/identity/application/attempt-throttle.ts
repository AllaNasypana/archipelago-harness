import type {
  TransactionContext,
  UnitOfWork,
} from '../../../common/unit-of-work.js';
import {
  decide,
  freshCounter,
  release,
  reserve,
  type CounterState,
} from '../domain/attempt-counter.js';
import { ThrottledError } from '../domain/errors.js';
import {
  scopesOf,
  type ThrottlePolicy,
  type ThrottleScope,
} from '../domain/throttle-policy.js';
import type {
  AttemptCounterRepository,
  CounterKey,
} from './attempt-counter-repository.js';
import type { ThrottleKeyHasher } from './throttle-key-hasher.js';

const CLEANUP_BATCH = 100;

export interface ScopeReservation {
  id: string;
  key: CounterKey;
  previous: CounterState;
  reserved: CounterState;
}

export type Reservation = Partial<Record<ThrottleScope, ScopeReservation>>;

const stateOf = ({
  failureCount,
  lastFailureAt,
  waitUntil,
  expiresAt,
}: CounterState): CounterState => ({
  failureCount,
  lastFailureAt,
  waitUntil,
  expiresAt,
});

function scopePolicy(policy: ThrottlePolicy, scope: ThrottleScope) {
  const declared = policy[scope];
  if (!declared) throw new Error(`Policy ${policy.name} has no ${scope} scope`);
  return declared;
}

/** Failure throttle of one policy: reserve a failure before the check, release or clear it after (BR-005). */
export class AttemptThrottle {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly counters: AttemptCounterRepository,
    private readonly keyHasher: ThrottleKeyHasher,
  ) {}

  /** Refuses with `ThrottledError` while a scope waits; otherwise counts the attempt as a failure. */
  async reserve(
    policy: ThrottlePolicy,
    keys: Partial<Record<ThrottleScope, string>>,
    now: Date,
  ): Promise<Reservation> {
    const reservation = await this.unitOfWork.run((tx) =>
      this.reserveInTransaction(policy, keys, now, tx),
    );
    await this.deleteExpired(policy.name, now);
    return reservation;
  }

  /** `reserve` inside the caller's transaction: a refusal or a later rollback discards it; no cleanup runs. */
  async reserveInTransaction(
    policy: ThrottlePolicy,
    keys: Partial<Record<ThrottleScope, string>>,
    now: Date,
    tx: TransactionContext,
  ): Promise<Reservation> {
    const scopes = scopesOf(policy);
    const locked: Partial<
      Record<
        ThrottleScope,
        { key: CounterKey; id: string; previous: CounterState }
      >
    > = {};
    for (const scope of scopes) {
      const key: CounterKey = {
        policy: policy.name,
        scope,
        keyHash: this.keyHasher.hash(keys[scope] ?? ''),
      };
      const stored = await this.counters.lockOrCreate(
        key,
        freshCounter(scopePolicy(policy, scope), now),
        tx,
      );
      locked[scope] = { key, id: stored.id, previous: stateOf(stored) };
    }

    const decision = decide(
      policy,
      Object.fromEntries(
        scopes.map((scope) => [scope, locked[scope]!.previous]),
      ),
      now,
    );
    if (!decision.admit) {
      throw new ThrottledError(
        decision.scope,
        decision.failureCount,
        decision.retryAfterSeconds,
      );
    }

    const result: Reservation = {};
    for (const scope of scopes) {
      const { id, key, previous } = locked[scope]!;
      const reserved = reserve(scopePolicy(policy, scope), previous, now);
      await this.counters.save(id, reserved, tx);
      result[scope] = { id, key, previous, reserved };
    }
    return result;
  }

  /** Reads one scope's counter under its row lock, creating a fresh row when none exists. */
  async lockCounter(
    policy: ThrottlePolicy,
    scope: ThrottleScope,
    key: string,
    now: Date,
    tx: TransactionContext,
  ): Promise<CounterState> {
    const stored = await this.counters.lockOrCreate(
      { policy: policy.name, scope, keyHash: this.keyHasher.hash(key) },
      freshCounter(scopePolicy(policy, scope), now),
      tx,
    );
    return stateOf(stored);
  }

  /** Success: the account counter goes away, the client keeps its earlier failures (C3). */
  async clearAfterSuccess(
    reservation: Reservation,
    tx: TransactionContext,
  ): Promise<void> {
    if (reservation.account) {
      await this.counters.deleteByKey(reservation.account.key, tx);
    }
    if (reservation.client) await this.releaseScope(reservation.client, tx);
  }

  /** Deletes one scope's counter row of `policy` (a missing row is a no-op). */
  clearCounter(
    policy: ThrottlePolicy,
    scope: ThrottleScope,
    key: string,
    tx: TransactionContext,
  ): Promise<void> {
    return this.counters.deleteByKey(
      { policy: policy.name, scope, keyHash: this.keyHasher.hash(key) },
      tx,
    );
  }

  /** Best effort after an unexpected error; it never throws. */
  async release(reservation: Reservation): Promise<void> {
    for (const scopeReservation of Object.values(reservation)) {
      try {
        await this.unitOfWork.run((tx) =>
          this.releaseScope(scopeReservation, tx),
        );
      } catch {
        // The original error matters more; an unreleased failure expires with its counter.
      }
    }
  }

  private async releaseScope(
    { id, previous, reserved }: ScopeReservation,
    tx: TransactionContext,
  ): Promise<void> {
    const current = await this.counters.lockById(id, tx);
    if (!current) return;
    await this.counters.save(
      id,
      release(stateOf(current), reserved, previous),
      tx,
    );
  }

  /** Best effort housekeeping in its own transaction; it never throws. */
  async deleteExpired(policy: string, now: Date): Promise<void> {
    try {
      await this.unitOfWork.run((tx) =>
        this.counters.deleteExpired(policy, now, CLEANUP_BATCH, tx),
      );
    } catch {
      // Cleanup is housekeeping; the next admitted attempt retries it.
    }
  }
}
