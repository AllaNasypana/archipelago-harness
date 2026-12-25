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
import { VERIFICATION_RESEND_TEST_POLICY } from '../../../../test/support/throttle-policy.js';
import type { CounterState } from '../domain/attempt-counter.js';
import {
  EmailAlreadyVerifiedError,
  SessionInvalidError,
  ThrottledError,
  VerificationEmailCooldownError,
} from '../domain/errors.js';
import type { CounterKey } from './attempt-counter-repository.js';
import { AttemptThrottle } from './attempt-throttle.js';
import { RequestVerificationEmail } from './request-verification-email.js';

const NOW = new Date('2026-01-01T00:10:00.000Z');
const at = (ms: number): Date => new Date(NOW.getTime() + ms);
const USER = 'user-1';
const CLIENT = '203.0.113.7';
const ACCOUNT_KEY: CounterKey = {
  policy: 'verification_resend',
  scope: 'account',
  keyHash: `h:${USER}`,
};
const CLIENT_KEY: CounterKey = {
  policy: 'verification_resend',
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

function setup(
  state: { emailVerifiedAt?: Date | null; requestedAt?: Date | null } = {},
) {
  const log: CallLog = [];
  const clock = new FakeClock(NOW);
  const unitOfWork = new PassThroughUnitOfWork(log);
  const accounts = new FakeAccountRepository(log);
  accounts.verificationStates[USER] = {
    emailVerifiedAt: state.emailVerifiedAt ?? null,
    verificationEmailRequestedAt:
      state.requestedAt === undefined ? null : state.requestedAt,
  };
  const counters = new FakeAttemptCounterRepository(log);
  const throttle = new AttemptThrottle(
    unitOfWork,
    counters,
    new FakeThrottleKeyHasher(),
  );
  const outbox = new FakeOutbox(log);
  const useCase = new RequestVerificationEmail(
    unitOfWork,
    clock,
    accounts,
    throttle,
    outbox,
    VERIFICATION_RESEND_TEST_POLICY,
  );
  // Rest args, not a default: an explicit `undefined` locale must reach the use case.
  const execute = (...args: [locale?: unknown, userId?: string]) =>
    useCase.execute({
      userId: args[1] ?? USER,
      clientKey: CLIENT,
      locale: args.length === 0 ? 'uk' : args[0],
    });
  return { log, clock, accounts, counters, outbox, throttle, execute };
}

describe('RequestVerificationEmail, accepted (AC-1)', () => {
  it('locks the user, reserves account then client, records the time, enqueues, commits, then cleans up (AC-1, AC-3, D-01-32)', async () => {
    const { log, execute } = setup();

    await execute();

    expect(log).toEqual([
      'uow.begin',
      'lockVerificationRequest',
      'counter.lockOrCreate',
      'counter.lockOrCreate',
      'counter.save',
      'counter.save',
      'recordVerificationEmailRequest',
      'enqueue',
      'uow.commit',
      'uow.begin',
      'counter.deleteExpired',
      'uow.commit',
    ]);
  });

  it('stores now as the request time and enqueues exactly one event with the user id and locale (AC-1)', async () => {
    const { accounts, outbox, execute } = setup({ requestedAt: at(-60_000) });

    await execute('uk');

    expect(accounts.recordedRequests).toEqual([{ userId: USER, at: NOW }]);
    expect(outbox.events.map(({ event }) => event)).toEqual([
      {
        type: 'identity.verification_email_requested',
        ids: { userId: USER },
        locale: 'uk',
      },
    ]);
  });

  it.each([
    ['uk', 'uk'],
    ['en', 'en'],
    ['fr', 'fr'],
    [42, undefined],
    [null, undefined],
    [undefined, undefined],
  ])(
    'passes locale %j on as %j, leaving normalization to the outbox (AC-1, F3)',
    async (locale, expected) => {
      const { outbox, execute } = setup();

      await execute(locale);

      expect(outbox.events[0]!.event.locale).toBe(expected);
    },
  );

  it('accepts a user that never requested one, with a null time (AC-1, A2)', async () => {
    const { accounts, execute } = setup({ requestedAt: null });

    await execute();

    expect(accounts.recordedRequests).toHaveLength(1);
  });

  it('accepts exactly 60 000 ms after the last request (AC-1)', async () => {
    const { accounts, execute } = setup({ requestedAt: at(-60_000) });

    await execute();

    expect(accounts.recordedRequests).toHaveLength(1);
  });

  it('keys the counters by user id and client key, counts once per scope and never clears or releases (AC-3)', async () => {
    const { counters, log, execute } = setup();

    await execute();

    expect(counters.row(ACCOUNT_KEY)).toMatchObject({ failureCount: 1 });
    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });
    expect(log).not.toContain('counter.deleteByKey');
    expect(log).not.toContain('counter.lockById');
    expect(counters.deleteExpiredCalls).toEqual([
      { policy: 'verification_resend', now: NOW, limit: 100 },
    ]);
  });

  it('reads now only after the user lock is held (AC-7, F5)', async () => {
    const { accounts, clock, outbox, execute } = setup({
      requestedAt: at(-59_000),
    });
    accounts.onLock = () => clock.advance(1_000);

    await execute();

    expect(accounts.recordedRequests).toEqual([
      { userId: USER, at: at(1_000) },
    ]);
    expect(outbox.events).toHaveLength(1);
  });

  it('refuses an unknown user row with SessionInvalidError and reserves and enqueues nothing (AC-4)', async () => {
    const { log, counters, outbox, execute } = setup();

    await expect(execute('uk', 'ghost')).rejects.toBeInstanceOf(
      SessionInvalidError,
    );

    expect(
      counters.row({ ...ACCOUNT_KEY, keyHash: 'h:ghost' }),
    ).toBeUndefined();
    expect(log).toEqual(['uow.begin', 'lockVerificationRequest']);
    expect(outbox.events).toEqual([]);
  });
});

describe('RequestVerificationEmail, cooldown (AC-2)', () => {
  it.each([
    { when: '59 999 ms ago', offset: -59_999, retry: 1 },
    { when: 'just now', offset: 0, retry: 60 },
  ])(
    'refuses a request accepted $when with $retry s and records and enqueues nothing',
    async ({ offset, retry }) => {
      const { accounts, outbox, execute } = setup({ requestedAt: at(offset) });

      const error: unknown = await execute().catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(VerificationEmailCooldownError);
      expect((error as VerificationEmailCooldownError).retryAfterSeconds).toBe(
        retry,
      );
      expect(accounts.recordedRequests).toEqual([]);
      expect(outbox.events).toEqual([]);
    },
  );

  it('throws inside the transaction, so no commit and no cleanup follow (AC-2)', async () => {
    const { log, execute } = setup({ requestedAt: at(-10_000) });

    await expect(execute()).rejects.toBeInstanceOf(
      VerificationEmailCooldownError,
    );

    expect(log).not.toContain('uow.commit');
    expect(log).not.toContain('recordVerificationEmailRequest');
    expect(log).not.toContain('enqueue');
    expect(log).not.toContain('counter.deleteExpired');
  });
});

describe('RequestVerificationEmail, throttle and the larger wait (AC-3, C4)', () => {
  it('refuses with the throttle wait when it is the larger one and keeps scope and failure count (AC-3, C4)', async () => {
    const { counters, accounts, outbox, execute } = setup({
      requestedAt: at(-30_000),
    });
    counters.seed(
      ACCOUNT_KEY,
      counter({ failureCount: 6, waitUntil: at(900_000) }),
    );

    const error: unknown = await execute().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ThrottledError);
    expect(error).toMatchObject({
      scope: 'account',
      failureCount: 6,
      retryAfterSeconds: 900,
    });
    expect(accounts.recordedRequests).toEqual([]);
    expect(outbox.events).toEqual([]);
  });

  it('refuses with the remaining cooldown when it is larger than the throttle wait (AC-3, C4)', async () => {
    const { counters, execute } = setup({ requestedAt: at(-15_000) });
    counters.seed(
      CLIENT_KEY,
      counter({ failureCount: 21, waitUntil: at(10_000) }),
    );

    const error: unknown = await execute().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ThrottledError);
    expect(error).toMatchObject({
      scope: 'client',
      failureCount: 21,
      retryAfterSeconds: 45,
    });
  });

  it('refuses with the throttle wait when the cooldown is over (AC-3)', async () => {
    const { counters, execute } = setup({ requestedAt: at(-120_000) });
    counters.seed(
      ACCOUNT_KEY,
      counter({ failureCount: 7, waitUntil: at(840_000) }),
    );

    const error: unknown = await execute().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ThrottledError);
    expect(error).toMatchObject({ scope: 'account', retryAfterSeconds: 840 });
  });

  it('refuses a throttled request with no write, no commit and no cleanup (AC-3)', async () => {
    const { log, accounts, outbox, counters, execute } = setup();
    counters.seed(
      ACCOUNT_KEY,
      counter({ failureCount: 6, waitUntil: at(600_000) }),
    );

    await expect(execute()).rejects.toBeInstanceOf(ThrottledError);

    expect(accounts.recordedRequests).toEqual([]);
    expect(outbox.events).toEqual([]);
    expect(log).not.toContain('uow.commit');
    expect(log).not.toContain('counter.deleteExpired');
  });
});

describe('RequestVerificationEmail, Verified user (AC-5)', () => {
  it('refuses with EmailAlreadyVerifiedError before any counter is locked, even in a cooldown and a throttle wait (AC-5)', async () => {
    const { log, counters, accounts, outbox, execute } = setup({
      emailVerifiedAt: at(-3_600_000),
      requestedAt: at(-10_000),
    });
    counters.seed(
      ACCOUNT_KEY,
      counter({ failureCount: 6, waitUntil: at(600_000) }),
    );

    await expect(execute()).rejects.toBeInstanceOf(EmailAlreadyVerifiedError);

    expect(log).toEqual(['uow.begin', 'lockVerificationRequest']);
    expect(accounts.recordedRequests).toEqual([]);
    expect(outbox.events).toEqual([]);
    expect(counters.row(ACCOUNT_KEY)).toMatchObject({ failureCount: 6 });
  });
});

describe('RequestVerificationEmail, two accounts behind one client (US-00-42-api)', () => {
  it('accepts both when the one that read the time first takes the client lock last (AC-4)', async () => {
    const { clock, accounts, counters, outbox, execute } = setup();
    accounts.verificationStates['user-2'] = {
      emailVerifiedAt: null,
      verificationEmailRequestedAt: null,
    };
    const held = holdFirstAtLock(counters, 'client');
    const first = execute('uk', USER);
    await held.arrived;
    clock.advance(5);
    await execute('uk', 'user-2');
    held.letGo();

    await expect(first).resolves.toBeUndefined();

    expect(outbox.events.map(({ event }) => event.ids)).toEqual([
      { userId: 'user-2' },
      { userId: USER },
    ]);
  });
});
