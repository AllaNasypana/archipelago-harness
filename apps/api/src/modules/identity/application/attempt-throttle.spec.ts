import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  FakeAttemptCounterRepository,
  FakeThrottleKeyHasher,
  holdFirstAtLock,
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import {
  clientKeysOnly,
  PASSWORD_RESET_TEST_POLICY,
  REGISTRATION_TEST_POLICY,
  SIGN_IN_TEST_POLICY,
} from '../../../../test/support/throttle-policy.js';
import type { CounterState } from '../domain/attempt-counter.js';
import { ThrottledError } from '../domain/errors.js';
import type { CounterKey } from './attempt-counter-repository.js';
import { AttemptThrottle, type Reservation } from './attempt-throttle.js';

const NOW = new FakeClock().now();
const at = (ms: number): Date => new Date(NOW.getTime() + ms);
const KEYS = { account: 'user@example.com', client: '203.0.113.7' };
const ACCOUNT_KEY: CounterKey = {
  policy: 'sign_in',
  scope: 'account',
  keyHash: 'h:user@example.com',
};
const CLIENT_KEY: CounterKey = {
  policy: 'sign_in',
  scope: 'client',
  keyHash: 'h:203.0.113.7',
};

const state = (overrides: Partial<CounterState> = {}): CounterState => ({
  failureCount: 0,
  lastFailureAt: NOW,
  waitUntil: NOW,
  expiresAt: at(900_000),
  ...overrides,
});

function setup() {
  const log: CallLog = [];
  const unitOfWork = new PassThroughUnitOfWork(log);
  const counters = new FakeAttemptCounterRepository(log);
  const keyHasher = new FakeThrottleKeyHasher();
  const throttle = new AttemptThrottle(unitOfWork, counters, keyHasher);
  return { log, unitOfWork, counters, keyHasher, throttle };
}

describe('AttemptThrottle.reserve (AC-1, AC-6, A5)', () => {
  it('hashes both keys before they reach the repository (AC-4, C4)', async () => {
    const { counters, keyHasher, throttle } = setup();

    await throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, NOW);

    expect([...keyHasher.inputs].sort()).toEqual(
      ['203.0.113.7', 'user@example.com'].sort(),
    );
    expect(counters.row(ACCOUNT_KEY)).toBeDefined();
    expect(counters.row(CLIENT_KEY)).toBeDefined();
  });

  it('locks the account row, then the client row, saves both, commits, then cleans up in its own transaction (AC-6)', async () => {
    const { log, counters, throttle } = setup();

    await throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, NOW);

    expect(log).toEqual([
      'uow.begin',
      'counter.lockOrCreate',
      'counter.lockOrCreate',
      'counter.save',
      'counter.save',
      'uow.commit',
      'uow.begin',
      'counter.deleteExpired',
      'uow.commit',
    ]);
    expect(counters.saves.map((save) => save.id)).toEqual([
      counters.row(ACCOUNT_KEY)!.id,
      counters.row(CLIENT_KEY)!.id,
    ]);
    expect(counters.deleteExpiredCalls).toEqual([
      { policy: 'sign_in', now: NOW, limit: 100 },
    ]);
  });

  it('reserves one failure in each scope from the domain rules (AC-1)', async () => {
    const { counters, throttle } = setup();
    counters.seed(ACCOUNT_KEY, state({ failureCount: 5 }));
    counters.seed(CLIENT_KEY, state({ failureCount: 20 }));

    await throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, at(10_000));

    expect(counters.row(ACCOUNT_KEY)).toMatchObject({
      failureCount: 6,
      lastFailureAt: at(10_000),
      waitUntil: at(40_000),
      expiresAt: at(910_000),
    });
    expect(counters.row(CLIENT_KEY)).toMatchObject({
      failureCount: 21,
      waitUntil: at(40_000),
    });
  });

  it('admits at the instant the wait ends (AC-3)', async () => {
    const { counters, throttle } = setup();
    counters.seed(
      ACCOUNT_KEY,
      state({ failureCount: 6, waitUntil: at(30_000) }),
    );

    await throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, at(30_000));

    expect(counters.row(ACCOUNT_KEY)?.failureCount).toBe(7);
  });

  it('refuses with the remaining wait, writes nothing and skips the cleanup (AC-1, AC-7a)', async () => {
    const { log, counters, throttle } = setup();
    const before = counters.seed(
      ACCOUNT_KEY,
      state({ failureCount: 6, waitUntil: at(30_000) }),
    );

    await expect(
      throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, at(1_000)),
    ).rejects.toMatchObject({
      name: 'ThrottledError',
      scope: 'account',
      failureCount: 6,
      retryAfterSeconds: 29,
    });

    expect(log).not.toContain('counter.save');
    expect(log).not.toContain('counter.deleteExpired');
    expect(log).not.toContain('uow.commit');
    expect(counters.row(ACCOUNT_KEY)).toEqual(before);
  });

  it('refuses with a ThrottledError instance (AC-1)', async () => {
    const { counters, throttle } = setup();
    counters.seed(
      CLIENT_KEY,
      state({ failureCount: 21, waitUntil: at(30_000) }),
    );

    await expect(
      throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, NOW),
    ).rejects.toBeInstanceOf(ThrottledError);
  });

  it('answers from the longer wait when both scopes are in a wait (AC-7b)', async () => {
    const { counters, throttle } = setup();
    counters.seed(
      ACCOUNT_KEY,
      state({ failureCount: 6, waitUntil: at(100_000) }),
    );
    counters.seed(
      CLIENT_KEY,
      state({ failureCount: 21, waitUntil: at(500_000) }),
    );

    await expect(
      throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, NOW),
    ).rejects.toMatchObject({
      scope: 'client',
      failureCount: 21,
      retryAfterSeconds: 500,
    });
  });

  it('still resolves when the cleanup fails (C4)', async () => {
    const { counters, throttle } = setup();
    counters.failDeleteExpired = true;

    await expect(
      throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, NOW),
    ).resolves.toBeDefined();

    expect(counters.row(ACCOUNT_KEY)?.failureCount).toBe(1);
  });
});

describe('AttemptThrottle.clearAfterSuccess (AC-3, A2, C3)', () => {
  it('deletes the account counter and puts the client counter back as it was (AC-3)', async () => {
    const { log, unitOfWork, counters, throttle } = setup();
    const previousClient = state({
      failureCount: 3,
      lastFailureAt: at(-60_000),
      waitUntil: at(-60_000),
      expiresAt: at(840_000),
    });
    counters.seed(ACCOUNT_KEY, state({ failureCount: 2 }));
    counters.seed(CLIENT_KEY, previousClient);
    const reservation = await throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, NOW);
    log.length = 0;

    await unitOfWork.run((tx) => throttle.clearAfterSuccess(reservation, tx));

    expect(counters.row(ACCOUNT_KEY)).toBeUndefined();
    expect(counters.row(CLIENT_KEY)).toMatchObject(previousClient);
    expect(log).toEqual([
      'uow.begin',
      'counter.deleteByKey',
      'counter.lockById',
      'counter.save',
      'uow.commit',
    ]);
  });

  it('only subtracts one from the client counter when a later reservation wrote since (A2)', async () => {
    const { unitOfWork, counters, throttle } = setup();
    counters.seed(CLIENT_KEY, state({ failureCount: 3 }));
    const first = await throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, at(1_000));
    await throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, at(2_000));

    await unitOfWork.run((tx) => throttle.clearAfterSuccess(first, tx));

    expect(counters.row(CLIENT_KEY)).toMatchObject({
      failureCount: 4,
      lastFailureAt: at(2_000),
    });
  });

  it('does nothing for a client row that no longer exists (F11)', async () => {
    const { log, unitOfWork, counters, throttle } = setup();
    const reservation = await throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, NOW);
    await unitOfWork.run((tx) => counters.deleteByKey(CLIENT_KEY, tx));
    const saves = counters.saves.length;
    log.length = 0;

    await expect(
      unitOfWork.run((tx) => throttle.clearAfterSuccess(reservation, tx)),
    ).resolves.toBeUndefined();

    expect(counters.saves).toHaveLength(saves);
    expect(counters.row(CLIENT_KEY)).toBeUndefined();
  });
});

describe('AttemptThrottle.release (AC-6, A2)', () => {
  it('puts both rows back as they were, account first, in one transaction each (AC-6)', async () => {
    const { log, counters, throttle } = setup();
    const accountBefore = state({
      failureCount: 2,
      lastFailureAt: at(-5_000),
      waitUntil: at(-5_000),
      expiresAt: at(895_000),
    });
    counters.seed(ACCOUNT_KEY, accountBefore);
    const reservation = await throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, NOW);
    log.length = 0;

    await throttle.release(reservation);

    expect(counters.row(ACCOUNT_KEY)).toMatchObject(accountBefore);
    expect(counters.row(CLIENT_KEY)).toMatchObject(state());
    expect(log).toEqual([
      'uow.begin',
      'counter.lockById',
      'counter.save',
      'uow.commit',
      'uow.begin',
      'counter.lockById',
      'counter.save',
      'uow.commit',
    ]);
    const lastTwoSaves = counters.saves.slice(-2).map((save) => save.id);
    expect(lastTwoSaves).toEqual([
      counters.row(ACCOUNT_KEY)!.id,
      counters.row(CLIENT_KEY)!.id,
    ]);
  });

  it('ignores a row that no longer exists and never throws (F11)', async () => {
    const { unitOfWork, counters, throttle } = setup();
    const reservation = await throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, NOW);
    await unitOfWork.run((tx) => counters.deleteByKey(ACCOUNT_KEY, tx));

    await expect(throttle.release(reservation)).resolves.toBeUndefined();

    expect(counters.row(ACCOUNT_KEY)).toBeUndefined();
    expect(counters.row(CLIENT_KEY)).toMatchObject(state());
  });

  it('never throws and still releases the client when the account release fails (AC-6)', async () => {
    const { counters, throttle } = setup();
    const reservation = await throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, NOW);
    counters.lockByIdFailures = 1;

    await expect(throttle.release(reservation)).resolves.toBeUndefined();

    expect(counters.row(ACCOUNT_KEY)?.failureCount).toBe(1);
    expect(counters.row(CLIENT_KEY)).toMatchObject(state());
  });

  it('never throws when both releases fail (AC-6)', async () => {
    const { counters, throttle } = setup();
    const reservation = await throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, NOW);
    counters.lockByIdFailures = 2;

    await expect(throttle.release(reservation)).resolves.toBeUndefined();
  });
});

describe('AttemptThrottle with a client-only policy (US-01-03-api AC-4, C6)', () => {
  const REGISTRATION_CLIENT_KEY: CounterKey = {
    policy: 'registration',
    scope: 'client',
    keyHash: 'h:203.0.113.7',
  };

  it('hashes, locks and saves only the client key, in one transaction, then cleans up', async () => {
    const { log, counters, keyHasher, throttle } = setup();

    await throttle.reserve(
      REGISTRATION_TEST_POLICY,
      clientKeysOnly('203.0.113.7'),
      NOW,
    );

    expect(keyHasher.inputs).toEqual(['203.0.113.7']);
    expect(log).toEqual([
      'uow.begin',
      'counter.lockOrCreate',
      'counter.save',
      'uow.commit',
      'uow.begin',
      'counter.deleteExpired',
      'uow.commit',
    ]);
    expect(counters.row(REGISTRATION_CLIENT_KEY)).toMatchObject({
      failureCount: 1,
    });
    expect(counters.deleteExpiredCalls).toEqual([
      { policy: 'registration', now: NOW, limit: 100 },
    ]);
  });

  it('refuses on the client scope, writes nothing and skips the cleanup', async () => {
    const { log, counters, throttle } = setup();
    const before = counters.seed(
      REGISTRATION_CLIENT_KEY,
      state({ failureCount: 11, waitUntil: at(30_000) }),
    );

    await expect(
      throttle.reserve(
        REGISTRATION_TEST_POLICY,
        clientKeysOnly('203.0.113.7'),
        at(1_000),
      ),
    ).rejects.toMatchObject({
      name: 'ThrottledError',
      scope: 'client',
      failureCount: 11,
      retryAfterSeconds: 29,
    });

    expect(log).not.toContain('counter.save');
    expect(log).not.toContain('counter.deleteExpired');
    expect(counters.row(REGISTRATION_CLIENT_KEY)).toEqual(before);
  });

  it('clearAfterSuccess deletes no key and puts the client counter back as it was', async () => {
    const { log, unitOfWork, counters, throttle } = setup();
    const previous = state({
      failureCount: 3,
      lastFailureAt: at(-60_000),
      waitUntil: at(-60_000),
      expiresAt: at(840_000),
    });
    counters.seed(REGISTRATION_CLIENT_KEY, previous);
    const reservation = await throttle.reserve(
      REGISTRATION_TEST_POLICY,
      clientKeysOnly('203.0.113.7'),
      NOW,
    );
    log.length = 0;

    await unitOfWork.run((tx) => throttle.clearAfterSuccess(reservation, tx));

    expect(log).toEqual([
      'uow.begin',
      'counter.lockById',
      'counter.save',
      'uow.commit',
    ]);
    expect(counters.row(REGISTRATION_CLIENT_KEY)).toMatchObject(previous);
  });

  it('release touches only the client row, in one transaction', async () => {
    const { log, counters, throttle } = setup();
    const reservation = await throttle.reserve(
      REGISTRATION_TEST_POLICY,
      clientKeysOnly('203.0.113.7'),
      NOW,
    );
    log.length = 0;

    await throttle.release(reservation);

    expect(log).toEqual([
      'uow.begin',
      'counter.lockById',
      'counter.save',
      'uow.commit',
    ]);
    expect(counters.row(REGISTRATION_CLIENT_KEY)).toMatchObject(state());
  });
});

describe('AttemptThrottle.reserveInTransaction (US-01-14-api AC-3, F4)', () => {
  const TX = { kind: 'transaction' } as const;

  it('uses the given transaction: it opens none of its own and runs no cleanup', async () => {
    const { log, counters, throttle } = setup();

    await throttle.reserveInTransaction(SIGN_IN_TEST_POLICY, KEYS, NOW, TX);

    expect(log).toEqual([
      'counter.lockOrCreate',
      'counter.lockOrCreate',
      'counter.save',
      'counter.save',
    ]);
    expect(counters.deleteExpiredCalls).toEqual([]);
  });

  it('reserves one failure per scope with the same decision curve as reserve', async () => {
    const { counters, throttle } = setup();
    counters.seed(ACCOUNT_KEY, state({ failureCount: 5 }));
    counters.seed(CLIENT_KEY, state({ failureCount: 20 }));

    const reservation = await throttle.reserveInTransaction(
      SIGN_IN_TEST_POLICY,
      KEYS,
      at(10_000),
      TX,
    );

    expect(counters.row(ACCOUNT_KEY)).toMatchObject({
      failureCount: 6,
      waitUntil: at(40_000),
    });
    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 21 });
    expect(reservation.account?.reserved.failureCount).toBe(6);
    expect(reservation.client?.reserved.failureCount).toBe(21);
  });

  it('refuses with ThrottledError and saves nothing while a scope waits', async () => {
    const { log, counters, throttle } = setup();
    const before = counters.seed(
      ACCOUNT_KEY,
      state({ failureCount: 6, waitUntil: at(30_000) }),
    );

    await expect(
      throttle.reserveInTransaction(SIGN_IN_TEST_POLICY, KEYS, at(1_000), TX),
    ).rejects.toMatchObject({
      name: 'ThrottledError',
      scope: 'account',
      retryAfterSeconds: 29,
    });

    expect(log).not.toContain('counter.save');
    expect(counters.row(ACCOUNT_KEY)).toEqual(before);
  });
});

describe('AttemptThrottle.lockCounter (US-01-09-api AC-5, AC-6)', () => {
  const tx = { kind: 'transaction' } as const;
  const RESET_ACCOUNT_KEY: CounterKey = {
    policy: 'password_reset',
    scope: 'account',
    keyHash: 'h:user@example.com',
  };

  it('creates a missing row from a fresh counter of the scope policy and returns its state (AC-6)', async () => {
    const { counters, throttle } = setup();

    const result = await throttle.lockCounter(
      PASSWORD_RESET_TEST_POLICY,
      'account',
      'user@example.com',
      NOW,
      tx,
    );

    expect(result).toEqual({
      failureCount: 0,
      lastFailureAt: NOW,
      waitUntil: NOW,
      expiresAt: at(3_600_000),
    });
    expect(counters.row(RESET_ACCOUNT_KEY)).toMatchObject({ failureCount: 0 });
  });

  it('returns an existing stored counter as it is, with only the state fields (AC-5)', async () => {
    const { counters, throttle } = setup();
    const stored = state({
      failureCount: 3,
      lastFailureAt: at(-10_000),
      waitUntil: at(-10_000),
      expiresAt: at(3_000_000),
    });
    counters.seed(RESET_ACCOUNT_KEY, stored);

    const result = await throttle.lockCounter(
      PASSWORD_RESET_TEST_POLICY,
      'account',
      'user@example.com',
      NOW,
      tx,
    );

    expect(result).toEqual(stored);
    expect(Object.keys(result).sort()).toEqual([
      'expiresAt',
      'failureCount',
      'lastFailureAt',
      'waitUntil',
    ]);
  });

  it('locks the row under the policy name, the scope and the hashed key, and writes nothing else (AC-6)', async () => {
    const { log, counters, keyHasher, throttle } = setup();

    await throttle.lockCounter(
      PASSWORD_RESET_TEST_POLICY,
      'client',
      '203.0.113.7',
      NOW,
      tx,
    );

    expect(keyHasher.inputs).toEqual(['203.0.113.7']);
    expect(
      counters.row({
        policy: 'password_reset',
        scope: 'client',
        keyHash: 'h:203.0.113.7',
      }),
    ).toBeDefined();
    expect(log).toEqual(['counter.lockOrCreate']);
  });

  it('throws for a scope the policy does not declare (AC-6)', async () => {
    const { throttle } = setup();

    await expect(
      throttle.lockCounter(
        REGISTRATION_TEST_POLICY,
        'account',
        'user@example.com',
        NOW,
        tx,
      ),
    ).rejects.toThrow(/no account scope/);
  });
});

describe('AttemptThrottle.clearCounter (US-01-10-api AC-3)', () => {
  const seedAll = (counters: ReturnType<typeof setup>['counters']) => {
    counters.seed(ACCOUNT_KEY, state({ failureCount: 3 }));
    counters.seed(CLIENT_KEY, state({ failureCount: 2 }));
    counters.seed(
      { ...ACCOUNT_KEY, keyHash: 'h:other@example.com' },
      state({ failureCount: 1 }),
    );
    counters.seed(
      { ...ACCOUNT_KEY, policy: 'password_reset' },
      state({ failureCount: 4 }),
    );
  };

  it('deletes only the counter of that policy, scope and hashed key (AC-3)', async () => {
    const { counters, keyHasher, unitOfWork, throttle } = setup();
    seedAll(counters);

    await unitOfWork.run((tx) =>
      throttle.clearCounter(
        SIGN_IN_TEST_POLICY,
        'account',
        'user@example.com',
        tx,
      ),
    );

    expect(keyHasher.inputs).toEqual(['user@example.com']);
    expect(counters.row(ACCOUNT_KEY)).toBeUndefined();
    expect(counters.row(CLIENT_KEY)).toBeDefined();
    expect(
      counters.row({ ...ACCOUNT_KEY, keyHash: 'h:other@example.com' }),
    ).toBeDefined();
    expect(
      counters.row({ ...ACCOUNT_KEY, policy: 'password_reset' }),
    ).toBeDefined();
  });

  it('does nothing and does not fail when the row is missing (AC-3)', async () => {
    const { counters, unitOfWork, throttle } = setup();

    await expect(
      unitOfWork.run((tx) =>
        throttle.clearCounter(
          SIGN_IN_TEST_POLICY,
          'account',
          'nobody@example.com',
          tx,
        ),
      ),
    ).resolves.toBeUndefined();

    expect(counters.row(ACCOUNT_KEY)).toBeUndefined();
  });
});

const REGISTRATION_KEY: CounterKey = {
  policy: 'registration',
  scope: 'client',
  keyHash: 'h:203.0.113.7',
};

describe('AttemptThrottle.reserve in inverted order (US-00-42-api)', () => {
  const registration = (
    throttle: AttemptThrottle,
    now: Date,
  ): ReturnType<AttemptThrottle['reserve']> =>
    throttle.reserve(
      REGISTRATION_TEST_POLICY,
      clientKeysOnly('203.0.113.7'),
      now,
    );

  /** A reads NOW and is held at the lock of `scope`; B reserves 5 ms later; then A takes it. */
  async function inverted(
    throttle: AttemptThrottle,
    counters: FakeAttemptCounterRepository,
    scope: 'account' | 'client',
    bKeys: { account: string; client: string },
    afterB: (reservation: Reservation) => Promise<void>,
  ) {
    const held = holdFirstAtLock(counters, scope);
    const a = throttle.reserve(SIGN_IN_TEST_POLICY, KEYS, NOW);
    await held.arrived;
    await afterB(await throttle.reserve(SIGN_IN_TEST_POLICY, bKeys, at(5)));
    held.letGo();
    return a;
  }

  const SAME_ACCOUNT = { account: KEYS.account, client: '198.51.100.9' };
  const SAME_CLIENT = { account: 'other@example.com', client: KEYS.client };

  it.each([
    ['account', SAME_ACCOUNT, 'still held', 2, 1],
    ['account', SAME_ACCOUNT, 'given back', 1, 1],
    ['client', SAME_CLIENT, 'still held', 1, 2],
    ['client', SAME_CLIENT, 'given back', 1, 1],
  ] as const)(
    "admits and counts an attempt held at the %s lock while a later one reserved (%j), B's reservation %s (AC-1, AC-4)",
    async (scope, bKeys, fate, accountCount, clientCount) => {
      const { counters, throttle } = setup();

      await expect(
        inverted(throttle, counters, scope, bKeys, async (b) => {
          if (fate === 'given back') await throttle.release(b);
        }),
      ).resolves.toBeDefined();

      expect(counters.row(ACCOUNT_KEY)?.failureCount).toBe(accountCount);
      expect(counters.row(CLIENT_KEY)?.failureCount).toBe(clientCount);
    },
  );

  it('admits the eleventh from an earlier reading after a free tenth, and it starts the 30 s wait (AC-2)', async () => {
    const { counters, throttle } = setup();
    counters.seed(
      REGISTRATION_KEY,
      state({
        failureCount: 9,
        lastFailureAt: at(-60_000),
        waitUntil: at(-60_000),
      }),
    );
    const held = holdFirstAtLock(counters, 'client');
    const a = registration(throttle, NOW);
    await held.arrived;
    await registration(throttle, at(5));
    held.letGo();

    await expect(a).resolves.toBeDefined();

    const row = counters.row(REGISTRATION_KEY)!;
    expect(row.failureCount).toBe(11);
    expect(row.waitUntil.getTime() - row.lastFailureAt.getTime()).toBe(30_000);
    await expect(registration(throttle, at(5))).rejects.toBeInstanceOf(
      ThrottledError,
    );
  });

  it('refuses an attempt that read the time before a wait started and takes the lock after it (AC-2)', async () => {
    const { counters, throttle } = setup();
    counters.seed(
      REGISTRATION_KEY,
      state({
        failureCount: 10,
        lastFailureAt: at(-60_000),
        waitUntil: at(-60_000),
      }),
    );
    const held = holdFirstAtLock(counters, 'client');
    const a = registration(throttle, NOW).catch((error: unknown) => error);
    await held.arrived;
    await registration(throttle, at(5));
    held.letGo();

    const error = await a;

    expect(error).toBeInstanceOf(ThrottledError);
    expect([30, 31]).toContain((error as ThrottledError).retryAfterSeconds);
    expect(counters.row(REGISTRATION_KEY)).toMatchObject({
      failureCount: 11,
      waitUntil: at(30_005),
    });
  });

  it('keeps a started wait when a success brings the count back within the free attempts (AC-3)', async () => {
    const { unitOfWork, counters, throttle } = setup();
    counters.seed(
      REGISTRATION_KEY,
      state({
        failureCount: 9,
        lastFailureAt: at(-60_000),
        waitUntil: at(-60_000),
      }),
    );
    const tenth = await registration(throttle, NOW);
    await registration(throttle, at(1_000));

    await unitOfWork.run((tx) => throttle.clearAfterSuccess(tenth, tx));

    expect(counters.row(REGISTRATION_KEY)).toMatchObject({
      failureCount: 10,
      waitUntil: at(31_000),
    });
    await expect(registration(throttle, at(30_999))).rejects.toMatchObject({
      retryAfterSeconds: 1,
    });
    await expect(registration(throttle, at(31_000))).resolves.toBeDefined();
  });

  it('keeps the wait another attempt started when every reading is the same millisecond (AC-3)', async () => {
    const { unitOfWork, counters, throttle } = setup();
    counters.seed(
      REGISTRATION_KEY,
      state({
        failureCount: 8,
        lastFailureAt: at(-60_000),
        waitUntil: at(-60_000),
      }),
    );
    const y = await registration(throttle, NOW);
    const a = await registration(throttle, NOW);
    await registration(throttle, NOW); // X fails: the eleventh, its reservation stays

    await unitOfWork.run((tx) => throttle.clearAfterSuccess(y, tx));
    await unitOfWork.run((tx) => throttle.clearAfterSuccess(a, tx));

    expect(counters.row(REGISTRATION_KEY)?.failureCount).toBe(9);
    await expect(registration(throttle, NOW)).rejects.toMatchObject({
      name: 'ThrottledError',
      retryAfterSeconds: 30,
    });
  });
});
