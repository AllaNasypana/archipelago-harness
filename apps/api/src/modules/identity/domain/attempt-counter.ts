import {
  scopesOf,
  type ScopePolicy,
  type ThrottlePolicy,
  type ThrottleScope,
} from './throttle-policy.js';

export interface CounterState {
  failureCount: number;
  lastFailureAt: Date;
  waitUntil: Date;
  expiresAt: Date;
}

export type ThrottleDecision =
  | { admit: true }
  | {
      admit: false;
      scope: ThrottleScope;
      failureCount: number;
      retryAfterSeconds: number;
    };

const MAX_DOUBLINGS = 40;

const plusSeconds = (date: Date, seconds: number): Date =>
  new Date(date.getTime() + seconds * 1000);

export function isExpired(state: CounterState, now: Date): boolean {
  return now.getTime() >= state.expiresAt.getTime();
}

/** Seconds to wait after the `failures`-th failure: free failures, then base, doubling up to the cap. */
export function waitSeconds(policy: ScopePolicy, failures: number): number {
  if (failures <= policy.freeFailures) return 0;
  const doublings = Math.min(failures - policy.freeFailures - 1, MAX_DOUBLINGS);
  return Math.min(
    policy.baseWaitSeconds * 2 ** doublings,
    policy.maxWaitSeconds,
  );
}

export function freshCounter(policy: ScopePolicy, now: Date): CounterState {
  return {
    failureCount: 0,
    lastFailureAt: now,
    waitUntil: now,
    expiresAt: plusSeconds(now, policy.counterExpirySeconds),
  };
}

/** Counts one more failure; an expired counter starts again from zero. */
export function reserve(
  policy: ScopePolicy,
  state: CounterState,
  now: Date,
): CounterState {
  const failureCount = (isExpired(state, now) ? 0 : state.failureCount) + 1;
  return {
    failureCount,
    lastFailureAt: now,
    waitUntil: plusSeconds(now, waitSeconds(policy, failureCount)),
    expiresAt: plusSeconds(now, policy.counterExpirySeconds),
  };
}

/** A free failure and a fresh counter store `now` in both times; only a wait ends later. */
const hasStartedWait = (state: CounterState): boolean =>
  state.waitUntil.getTime() > state.lastFailureAt.getTime();

/**
 * Undoes a reservation: the previous state when nothing wrote since, otherwise one failure less.
 * A wait another attempt started counts as a write, so it is kept.
 */
export function release(
  current: CounterState,
  reserved: CounterState,
  previous: CounterState,
): CounterState {
  const untouched =
    current.failureCount === reserved.failureCount &&
    current.lastFailureAt.getTime() === reserved.lastFailureAt.getTime() &&
    current.waitUntil.getTime() === reserved.waitUntil.getTime();
  return untouched
    ? previous
    : { ...current, failureCount: Math.max(0, current.failureCount - 1) };
}

/**
 * Refuses only while a live counter has a started wait running, so an attempt that read the time
 * before another and reaches the counter after it is not refused without one. The longer remaining
 * wait answers, `account` on a tie.
 */
export function decide(
  policy: ThrottlePolicy,
  states: Partial<Record<ThrottleScope, CounterState>>,
  now: Date,
): ThrottleDecision {
  let refusal: ThrottleDecision = { admit: true };
  let longest = 0;
  for (const scope of scopesOf(policy)) {
    const state = states[scope];
    if (!state) continue;
    const remainingMs = state.waitUntil.getTime() - now.getTime();
    if (
      hasStartedWait(state) &&
      !isExpired(state, now) &&
      remainingMs > longest
    ) {
      longest = remainingMs;
      refusal = {
        admit: false,
        scope,
        failureCount: state.failureCount,
        retryAfterSeconds: Math.max(1, Math.ceil(remainingMs / 1000)),
      };
    }
  }
  return refusal;
}
