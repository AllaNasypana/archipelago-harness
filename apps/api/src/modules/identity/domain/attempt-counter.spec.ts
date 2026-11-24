import {
  ACCOUNT_POLICY,
  CLIENT_POLICY,
  REGISTRATION_TEST_POLICY,
  SIGN_IN_TEST_POLICY,
} from '../../../../test/support/throttle-policy.js';
import {
  decide,
  freshCounter,
  isExpired,
  release,
  reserve,
  waitSeconds,
  type CounterState,
} from './attempt-counter.js';

const NOW = new Date('2026-01-01T00:00:00.000Z');
const at = (ms: number): Date => new Date(NOW.getTime() + ms);

function counter(overrides: Partial<CounterState> = {}): CounterState {
  return {
    failureCount: 0,
    lastFailureAt: NOW,
    waitUntil: NOW,
    expiresAt: at(900_000),
    ...overrides,
  };
}

describe('waitSeconds (AC-1, C2)', () => {
  it.each([
    [1, 0],
    [5, 0],
    [6, 30],
    [7, 60],
    [8, 120],
    [9, 240],
    [10, 480],
    [11, 900],
    [12, 900],
    [40, 900],
    [1000, 900],
  ])('account: failure %i waits %i s', (failures, expected) => {
    expect(waitSeconds(ACCOUNT_POLICY, failures)).toBe(expected);
  });

  it.each([
    [20, 0],
    [21, 30],
    [22, 60],
    [25, 480],
    [26, 900],
    [27, 900],
  ])('client: failure %i waits %i s', (failures, expected) => {
    expect(waitSeconds(CLIENT_POLICY, failures)).toBe(expected);
  });

  it('never waits more than maxWaitSeconds (AC-3)', () => {
    const policy = {
      ...ACCOUNT_POLICY,
      baseWaitSeconds: 400,
      maxWaitSeconds: 500,
    };

    expect(waitSeconds(policy, 6)).toBe(400);
    expect(waitSeconds(policy, 7)).toBe(500);
  });
});

describe('isExpired (AC-3, C2)', () => {
  it('is false one millisecond before expiresAt and true from expiresAt on', () => {
    const state = counter({ failureCount: 3, expiresAt: at(900_000) });

    expect(isExpired(state, at(899_999))).toBe(false);
    expect(isExpired(state, at(900_000))).toBe(true);
    expect(isExpired(state, at(900_001))).toBe(true);
  });
});

describe('freshCounter', () => {
  it('has no failures, every time equal to now, and expires counterExpirySeconds later (AC-3)', () => {
    expect(freshCounter(ACCOUNT_POLICY, NOW)).toEqual({
      failureCount: 0,
      lastFailureAt: NOW,
      waitUntil: NOW,
      expiresAt: at(900_000),
    });
  });
});

describe('reserve (AC-1, AC-3, A5)', () => {
  it('counts one more failure and sets the wait from the new count (AC-1)', () => {
    const before = counter({ failureCount: 5, expiresAt: at(900_000) });
    const now = at(10_000);

    expect(reserve(ACCOUNT_POLICY, before, now)).toEqual({
      failureCount: 6,
      lastFailureAt: now,
      waitUntil: at(40_000),
      expiresAt: at(910_000),
    });
  });

  it('keeps waitUntil at now while the count is within the free failures (AC-1)', () => {
    const next = reserve(ACCOUNT_POLICY, counter({ failureCount: 4 }), NOW);

    expect(next.failureCount).toBe(5);
    expect(next.waitUntil).toEqual(NOW);
  });

  it('doubles the wait for each further failure up to the cap (AC-1)', () => {
    let state = counter({ failureCount: 5 });
    const waits: number[] = [];
    for (let i = 0; i < 7; i += 1) {
      state = reserve(ACCOUNT_POLICY, state, NOW);
      waits.push((state.waitUntil.getTime() - NOW.getTime()) / 1000);
    }

    expect(waits).toEqual([30, 60, 120, 240, 480, 900, 900]);
  });

  it('starts again at 1 when the counter has expired (AC-3)', () => {
    const expired = counter({
      failureCount: 9,
      waitUntil: at(-1_000_000),
      expiresAt: NOW,
    });

    expect(reserve(ACCOUNT_POLICY, expired, NOW)).toEqual({
      failureCount: 1,
      lastFailureAt: NOW,
      waitUntil: NOW,
      expiresAt: at(900_000),
    });
  });

  it('counts on when the row expires one millisecond later (AC-3)', () => {
    const live = counter({ failureCount: 3, expiresAt: at(1) });

    expect(reserve(ACCOUNT_POLICY, live, NOW).failureCount).toBe(4);
  });

  it('ends the cap wait exactly at the counter expiry when max equals expiry (AC-3)', () => {
    const next = reserve(ACCOUNT_POLICY, counter({ failureCount: 10 }), NOW);

    expect(next.waitUntil).toEqual(at(900_000));
    expect(next.expiresAt).toEqual(next.waitUntil);
  });

  it('does not change the state it is given', () => {
    const before = counter({ failureCount: 5 });
    const copy = structuredClone(before);

    reserve(ACCOUNT_POLICY, before, at(5_000));

    expect(before).toEqual(copy);
  });
});

describe('release (AC-3, A2)', () => {
  const previous = counter({
    failureCount: 3,
    lastFailureAt: at(-60_000),
    waitUntil: at(-60_000),
    expiresAt: at(840_000),
  });
  const now = at(5_000);

  it('restores the row exactly as it was, expiresAt included, when nothing wrote since', () => {
    const reserved = reserve(ACCOUNT_POLICY, previous, now);

    expect(release(reserved, reserved, previous)).toEqual(previous);
  });

  it('only subtracts one failure, leaving every time, when a later reservation wrote since', () => {
    const reserved = reserve(ACCOUNT_POLICY, previous, now);
    const later = reserve(ACCOUNT_POLICY, reserved, at(6_000));

    expect(release(later, reserved, previous)).toEqual({
      ...later,
      failureCount: later.failureCount - 1,
    });
  });

  it('subtracts when only the failure time differs from the reservation', () => {
    const reserved = reserve(ACCOUNT_POLICY, previous, now);
    const current = { ...reserved, lastFailureAt: at(9_000) };

    expect(release(current, reserved, previous)).toEqual({
      ...current,
      failureCount: reserved.failureCount - 1,
    });
  });

  it('never goes below zero', () => {
    const reserved = reserve(ACCOUNT_POLICY, previous, now);
    const current = counter({ failureCount: 0, lastFailureAt: at(9_000) });

    expect(release(current, reserved, previous).failureCount).toBe(0);
  });
});

describe('decide (AC-1, AC-2, AC-7)', () => {
  const states = (
    account: Partial<CounterState> = {},
    client: Partial<CounterState> = {},
  ) => ({ account: counter(account), client: counter(client) });

  it('admits when neither scope is in a wait', () => {
    expect(decide(SIGN_IN_TEST_POLICY, states(), NOW)).toEqual({ admit: true });
  });

  it('refuses an account in a wait with the remaining whole seconds (AC-1)', () => {
    const decision = decide(
      SIGN_IN_TEST_POLICY,
      states({ failureCount: 6, waitUntil: at(30_000) }),
      NOW,
    );

    expect(decision).toEqual({
      admit: false,
      scope: 'account',
      failureCount: 6,
      retryAfterSeconds: 30,
    });
  });

  it('refuses one millisecond before waitUntil and admits at waitUntil (AC-1, AC-3)', () => {
    const wait = states({ failureCount: 6, waitUntil: at(30_000) });

    expect(decide(SIGN_IN_TEST_POLICY, wait, at(29_999))).toMatchObject({
      admit: false,
      retryAfterSeconds: 1,
    });
    expect(decide(SIGN_IN_TEST_POLICY, wait, at(30_000))).toEqual({
      admit: true,
    });
    expect(decide(SIGN_IN_TEST_POLICY, wait, at(30_001))).toEqual({
      admit: true,
    });
  });

  it.each([
    [30_000, 30],
    [29_001, 30],
    [29_000, 29],
    [1_001, 2],
    [1_000, 1],
    [1, 1],
  ])('rounds %i ms up to %i s, never to 0 (AC-1)', (ms, seconds) => {
    const decision = decide(
      SIGN_IN_TEST_POLICY,
      states({ failureCount: 6, waitUntil: at(ms) }),
      NOW,
    );

    expect(decision).toMatchObject({
      admit: false,
      retryAfterSeconds: seconds,
    });
  });

  it('refuses a client in a wait with scope client (AC-2)', () => {
    const decision = decide(
      SIGN_IN_TEST_POLICY,
      states({}, { failureCount: 21, waitUntil: at(30_000) }),
      NOW,
    );

    expect(decision).toEqual({
      admit: false,
      scope: 'client',
      failureCount: 21,
      retryAfterSeconds: 30,
    });
  });

  it('answers from the longer wait: client over account (AC-7b)', () => {
    const decision = decide(
      SIGN_IN_TEST_POLICY,
      states(
        { failureCount: 6, waitUntil: at(100_000) },
        { failureCount: 21, waitUntil: at(500_000) },
      ),
      NOW,
    );

    expect(decision).toEqual({
      admit: false,
      scope: 'client',
      failureCount: 21,
      retryAfterSeconds: 500,
    });
  });

  it('answers from the longer wait: account over client (AC-7b)', () => {
    const decision = decide(
      SIGN_IN_TEST_POLICY,
      states(
        { failureCount: 9, waitUntil: at(500_000) },
        { failureCount: 21, waitUntil: at(100_000) },
      ),
      NOW,
    );

    expect(decision).toEqual({
      admit: false,
      scope: 'account',
      failureCount: 9,
      retryAfterSeconds: 500,
    });
  });

  it('answers with scope account on a tie (AC-7b)', () => {
    const decision = decide(
      SIGN_IN_TEST_POLICY,
      states(
        { failureCount: 9, waitUntil: at(240_000) },
        { failureCount: 24, waitUntil: at(240_000) },
      ),
      NOW,
    );

    expect(decision).toEqual({
      admit: false,
      scope: 'account',
      failureCount: 9,
      retryAfterSeconds: 240,
    });
  });

  it('ignores an expired row and lets the other scope decide (AC-3)', () => {
    const expiredAccount = {
      failureCount: 9,
      lastFailureAt: at(-1_000_000),
      waitUntil: at(-900_000),
      expiresAt: NOW,
    };

    expect(
      decide(
        SIGN_IN_TEST_POLICY,
        states(expiredAccount, { failureCount: 21, waitUntil: at(30_000) }),
        NOW,
      ),
    ).toMatchObject({ admit: false, scope: 'client' });
    expect(decide(SIGN_IN_TEST_POLICY, states(expiredAccount), NOW)).toEqual({
      admit: true,
    });
  });

  it('changes no state when it refuses (AC-7a)', () => {
    const wait = states({ failureCount: 6, waitUntil: at(30_000) });
    const copy = structuredClone(wait);

    decide(SIGN_IN_TEST_POLICY, wait, NOW);

    expect(wait).toEqual(copy);
  });
});

describe('decide for a client-only policy (US-01-03-api AC-4, C6)', () => {
  // The states argument carries only the scopes the policy declares (plan #10).
  const clientOnly = (state: CounterState) =>
    ({ client: state }) as unknown as Parameters<typeof decide>[1];

  it('admits on a client state that is not waiting', () => {
    expect(
      decide(REGISTRATION_TEST_POLICY, clientOnly(counter()), NOW),
    ).toEqual({ admit: true });
  });

  it('refuses on the client state alone, naming the client scope and the remaining wait', () => {
    const decision = decide(
      REGISTRATION_TEST_POLICY,
      clientOnly(counter({ failureCount: 11, waitUntil: at(30_000) })),
      at(1_000),
    );

    expect(decision).toEqual({
      admit: false,
      scope: 'client',
      failureCount: 11,
      retryAfterSeconds: 29,
    });
  });

  it('admits again once the wait has passed', () => {
    expect(
      decide(
        REGISTRATION_TEST_POLICY,
        clientOnly(counter({ failureCount: 11, waitUntil: at(30_000) })),
        at(30_000),
      ),
    ).toEqual({ admit: true });
  });
});
