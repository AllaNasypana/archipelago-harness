import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  FakeAccountRepository,
  FakeAttemptCounterRepository,
  FakeOutbox,
  FakeThrottleKeyHasher,
  holdFirstAtLock,
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { PASSWORD_RESET_TEST_POLICY } from '../../../../test/support/throttle-policy.js';
import type { CounterState } from '../domain/attempt-counter.js';
import {
  PasswordResetCooldownError,
  ThrottledError,
} from '../domain/errors.js';
import type { CounterKey } from './attempt-counter-repository.js';
import { AttemptThrottle } from './attempt-throttle.js';
import { RequestPasswordReset } from './request-password-reset.js';

const NOW = new Date('2026-01-01T00:10:00.000Z');
const at = (ms: number): Date => new Date(NOW.getTime() + ms);
const CLIENT = '203.0.113.7';
const KNOWN = '  Ada@Example.COM ';
const KNOWN_NORMALIZED = 'ada@example.com';
const UNKNOWN = 'ghost@example.com';
const accountKey = (normalized: string): CounterKey => ({
  policy: 'password_reset',
  scope: 'account',
  keyHash: `h:${normalized}`,
});
const CLIENT_KEY: CounterKey = {
  policy: 'password_reset',
  scope: 'client',
  keyHash: `h:${CLIENT}`,
};
const counter = (overrides: Partial<CounterState> = {}): CounterState => ({
  failureCount: 0,
  lastFailureAt: NOW,
  waitUntil: NOW,
  expiresAt: at(3_600_000),
  ...overrides,
});

function setup() {
  const log: CallLog = [];
  const clock = new FakeClock(NOW);
  const unitOfWork = new PassThroughUnitOfWork(log);
  const accounts = new FakeAccountRepository(log, {
    [KNOWN_NORMALIZED]: { userId: 'user-1', passwordHash: null },
    'bob@example.com': { userId: 'user-2', passwordHash: null },
  });
  const counters = new FakeAttemptCounterRepository(log);
  const throttle = new AttemptThrottle(
    unitOfWork,
    counters,
    new FakeThrottleKeyHasher(),
  );
  const outbox = new FakeOutbox(log);
  const useCase = new RequestPasswordReset(
    unitOfWork,
    clock,
    accounts,
    throttle,
    outbox,
    PASSWORD_RESET_TEST_POLICY,
  );
  // Rest args, not a default: an explicit `undefined` locale must reach the use case.
  const execute = (...args: [locale?: unknown, email?: string]) =>
    useCase.execute({
      email: args[1] ?? KNOWN,
      clientKey: CLIENT,
      locale: args.length === 0 ? 'uk' : args[0],
    });
  const caught = (email: string) =>
    execute('uk', email).catch((error: unknown) => error);
  return { log, clock, accounts, counters, outbox, execute, caught };
}

describe('RequestPasswordReset, accepted (AC-2)', () => {
  it('locks the account counter twice, then the client, saves, looks the account up, enqueues, commits, then cleans up (AC-2)', async () => {
    const { log, execute } = setup();

    await execute();

    expect(log).toEqual([
      'uow.begin',
      'counter.lockOrCreate',
      'counter.lockOrCreate',
      'counter.lockOrCreate',
      'counter.save',
      'counter.save',
      'findCredentials',
      'enqueue',
      'uow.commit',
      'uow.begin',
      'counter.deleteExpired',
      'uow.commit',
    ]);
  });

  it('finds the account by the normalized email and enqueues one event with only the user id and the locale (AC-2)', async () => {
    const { accounts, outbox, execute } = setup();

    await execute('uk');

    expect(accounts.lookups).toEqual([KNOWN_NORMALIZED]);
    expect(outbox.events.map(({ event }) => event)).toEqual([
      {
        type: 'identity.password_reset_requested',
        ids: { userId: 'user-1' },
        locale: 'uk',
      },
    ]);
  });

  it('enqueues nothing for an unknown email and still resolves (AC-2)', async () => {
    const { outbox, counters, execute } = setup();

    await expect(execute('uk', UNKNOWN)).resolves.toBeUndefined();

    expect(outbox.events).toEqual([]);
    expect(counters.row(accountKey(UNKNOWN))).toMatchObject({
      failureCount: 1,
    });
  });

  it.each([
    ['uk', 'uk'],
    ['en', 'en'],
    ['fr', 'fr'],
    [42, undefined],
    [null, undefined],
    [undefined, undefined],
  ])(
    'passes locale %j on as %j, leaving normalization to the outbox (AC-2)',
    async (locale, expected) => {
      const { outbox, execute } = setup();

      await execute(locale);

      expect(outbox.events[0]!.event.locale).toBe(expected);
    },
  );

  it('counts once per scope, keyed by the normalized email and the client key, and never clears or releases (AC-2, AC-6)', async () => {
    const { counters, log, execute } = setup();

    await execute();

    expect(counters.row(accountKey(KNOWN_NORMALIZED))).toMatchObject({
      failureCount: 1,
    });
    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });
    expect(log).not.toContain('counter.deleteByKey');
    expect(log).not.toContain('counter.lockById');
  });

  it('runs deleteExpired for password_reset with the request time after commit (AC-2)', async () => {
    const { counters, log, execute } = setup();

    await execute();

    expect(counters.deleteExpiredCalls).toEqual([
      { policy: 'password_reset', now: NOW, limit: 100 },
    ]);
    expect(log.indexOf('counter.deleteExpired')).toBeGreaterThan(
      log.indexOf('uow.commit'),
    );
  });

  it('accepts exactly 60 000 ms after the last accepted request (AC-5)', async () => {
    const { counters, outbox, execute } = setup();
    counters.seed(
      accountKey(KNOWN_NORMALIZED),
      counter({ failureCount: 1, lastFailureAt: at(-60_000) }),
    );

    await execute();

    expect(outbox.events).toHaveLength(1);
  });
});

describe('RequestPasswordReset, cooldown (AC-5)', () => {
  it('refuses a request 10 s after the last accepted one with 50 s, after the reservation, with no lookup and no enqueue (AC-5)', async () => {
    const { log, counters, outbox, caught } = setup();
    counters.seed(
      accountKey(KNOWN_NORMALIZED),
      counter({ failureCount: 1, lastFailureAt: at(-10_000) }),
    );

    const error = await caught(KNOWN);

    expect(error).toBeInstanceOf(PasswordResetCooldownError);
    expect((error as PasswordResetCooldownError).retryAfterSeconds).toBe(50);
    expect(log).toContain('counter.save');
    expect(log).not.toContain('findCredentials');
    expect(log).not.toContain('enqueue');
    expect(log).not.toContain('uow.commit');
    expect(log).not.toContain('counter.deleteExpired');
    expect(outbox.events).toEqual([]);
  });

  it('refuses a known and an unknown email alike, with the same error and retry value (AC-5, D-01-33)', async () => {
    const { counters, caught } = setup();
    for (const email of [KNOWN_NORMALIZED, UNKNOWN]) {
      counters.seed(
        accountKey(email),
        counter({ failureCount: 1, lastFailureAt: at(-10_000) }),
      );
    }

    const known = await caught(KNOWN);
    const unknown = await caught(UNKNOWN);

    expect(known).toBeInstanceOf(PasswordResetCooldownError);
    expect(unknown).toBeInstanceOf(PasswordResetCooldownError);
    expect((known as PasswordResetCooldownError).retryAfterSeconds).toBe(
      (unknown as PasswordResetCooldownError).retryAfterSeconds,
    );
  });
});

describe('RequestPasswordReset, throttle and the larger wait (AC-6, D-01-33)', () => {
  it('refuses with the client throttle wait when it is larger than the cooldown (AC-6)', async () => {
    const { counters, outbox, caught } = setup();
    counters.seed(
      accountKey(KNOWN_NORMALIZED),
      counter({ failureCount: 1, lastFailureAt: at(-10_000) }),
    );
    counters.seed(
      CLIENT_KEY,
      counter({ failureCount: 21, waitUntil: at(900_000) }),
    );

    const error = await caught(KNOWN);

    expect(error).toBeInstanceOf(ThrottledError);
    expect(error).toMatchObject({
      scope: 'client',
      failureCount: 21,
      retryAfterSeconds: 900,
    });
    expect(outbox.events).toEqual([]);
  });

  it('refuses with the remaining cooldown when it is larger than the throttle wait (AC-6)', async () => {
    const { counters, caught } = setup();
    counters.seed(
      accountKey(KNOWN_NORMALIZED),
      counter({ failureCount: 1, lastFailureAt: at(-10_000) }),
    );
    counters.seed(
      CLIENT_KEY,
      counter({ failureCount: 21, waitUntil: at(30_000) }),
    );

    const error = await caught(KNOWN);

    expect(error).toBeInstanceOf(ThrottledError);
    expect(error).toMatchObject({ scope: 'client', retryAfterSeconds: 50 });
  });

  it('passes the throttle wait through when there is no cooldown (AC-6)', async () => {
    const { counters, caught } = setup();
    counters.seed(
      accountKey(KNOWN_NORMALIZED),
      counter({
        failureCount: 6,
        lastFailureAt: at(-120_000),
        waitUntil: at(840_000),
      }),
    );

    const error = await caught(KNOWN);

    expect(error).toBeInstanceOf(ThrottledError);
    expect(error).toMatchObject({ scope: 'account', retryAfterSeconds: 840 });
  });

  it.each([
    ['a known email', KNOWN],
    ['an unknown email', UNKNOWN],
  ])(
    'enqueues nothing, commits nothing and cleans up nothing on a throttle wait for %s (AC-6)',
    async (_name, email) => {
      const { log, counters, outbox, caught } = setup();
      counters.seed(
        accountKey(email.trim().toLowerCase()),
        counter({
          failureCount: 6,
          lastFailureAt: at(-120_000),
          waitUntil: at(840_000),
        }),
      );

      expect(await caught(email)).toBeInstanceOf(ThrottledError);

      expect(outbox.events).toEqual([]);
      expect(log).not.toContain('enqueue');
      expect(log).not.toContain('uow.commit');
      expect(log).not.toContain('counter.deleteExpired');
    },
  );
});

describe('RequestPasswordReset in inverted order (US-00-42-api)', () => {
  it('accepts two accounts behind one client when the earlier reading takes the client lock last (AC-4)', async () => {
    const { clock, counters, outbox, execute } = setup();
    const held = holdFirstAtLock(counters, 'client');
    const first = execute('uk', KNOWN);
    await held.arrived;
    clock.advance(5);
    await execute('uk', 'bob@example.com');
    held.letGo();

    await expect(first).resolves.toBeUndefined();

    expect(outbox.events.map(({ event }) => event.ids)).toEqual([
      { userId: 'user-2' },
      { userId: 'user-1' },
    ]);
  });

  it('accepts exactly one of two resets for one account and refuses the earlier reading (AC-5)', async () => {
    const { clock, counters, outbox, execute, caught } = setup();
    const held = holdFirstAtLock(counters, 'account');
    const first = caught(KNOWN);
    await held.arrived;
    clock.advance(5);
    await execute('uk', KNOWN);
    held.letGo();

    const error = (await first) as { code: string; retryAfterSeconds: number };

    expect(error.code).toBe('rate_limited');
    expect([60, 61]).toContain(error.retryAfterSeconds);
    expect(outbox.events).toHaveLength(1);
  });
});
