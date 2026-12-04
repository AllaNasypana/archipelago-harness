import { FakeClock } from '../../../../test/support/fake-clock.js';
import { FakePasswordHasher } from '../../../../test/support/fake-password-hasher.js';
import {
  FakeAccessTokenIssuer,
  FakeAccountRepository,
  FakeAttemptCounterRepository,
  FakeRefreshTokenGenerator,
  FakeSessionRepository,
  FakeThrottleKeyHasher,
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { REGISTRATION_TEST_POLICY } from '../../../../test/support/throttle-policy.js';
import type { CounterState } from '../domain/attempt-counter.js';
import {
  EmailAlreadyRegisteredError,
  ThrottledError,
} from '../domain/errors.js';
import { newSessionTimes } from '../domain/session-lifetime.js';
import type { CounterKey } from './attempt-counter-repository.js';
import { AccountRegistration } from './account-registration.js';
import { AttemptThrottle } from './attempt-throttle.js';

const NOW = new Date('2026-01-01T00:00:00.000Z');
const at = (ms: number): Date => new Date(NOW.getTime() + ms);
const CLIENT = '203.0.113.7';
const CLIENT_KEY: CounterKey = {
  policy: 'registration',
  scope: 'client',
  keyHash: `h:${CLIENT}`,
};
const PASSWORD = 'Abcdef1!';
const TX = { kind: 'transaction' } as const;
const DETAILS = {
  fullName: 'Ada Lovelace',
  email: 'Ada@Example.COM',
  timeZone: 'Europe/Kyiv' as unknown,
  termsAcceptedAt: NOW,
};
const counter = (overrides: Partial<CounterState> = {}): CounterState => ({
  failureCount: 0,
  lastFailureAt: NOW,
  waitUntil: NOW,
  expiresAt: at(900_000),
  ...overrides,
});

function setup() {
  const log: CallLog = [];
  const hasher = new FakePasswordHasher(log);
  const accounts = new FakeAccountRepository(log);
  const sessions = new FakeSessionRepository(log);
  const tokens = new FakeAccessTokenIssuer(log);
  const unitOfWork = new PassThroughUnitOfWork(log);
  const counters = new FakeAttemptCounterRepository(log);
  const keyHasher = new FakeThrottleKeyHasher();
  const registration = new AccountRegistration(
    new FakeClock(NOW),
    accounts,
    sessions,
    hasher,
    tokens,
    new FakeRefreshTokenGenerator(),
    new AttemptThrottle(unitOfWork, counters, keyHasher),
    REGISTRATION_TEST_POLICY,
  );
  return {
    log,
    hasher,
    accounts,
    sessions,
    tokens,
    counters,
    keyHasher,
    registration,
  };
}

/** The nesting depth of `uow.begin` / `uow.commit` at the first call named `name`. */
function depthAt(log: CallLog, name: string): number {
  let depth = 0;
  for (const entry of log) {
    if (entry === 'uow.begin') depth += 1;
    else if (entry === 'uow.commit') depth -= 1;
    else if (entry === name) return depth;
  }
  throw new Error(`${name} was not called`);
}

describe('AccountRegistration.begin (AC-1, AC-4, C6)', () => {
  it('reserves the registration policy for the client key only, before it hashes (AC-1, AC-4)', async () => {
    const { log, counters, keyHasher, registration } = setup();

    await registration.begin({ clientKey: CLIENT, password: PASSWORD });

    expect(keyHasher.inputs).toEqual([CLIENT]);
    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });
    expect(log.indexOf('hash')).toBeGreaterThan(
      log.lastIndexOf('counter.save'),
    );
  });

  it('hashes the password outside any transaction (api-patterns §1)', async () => {
    const { log, hasher, registration } = setup();

    await registration.begin({ clientKey: CLIENT, password: PASSWORD });

    expect(hasher.hashCalls).toEqual([PASSWORD]);
    expect(depthAt(log, 'hash')).toBe(0);
  });

  it('refuses with ThrottledError and hashes nothing while the client waits (AC-4)', async () => {
    const { hasher, counters, registration } = setup();
    counters.seed(
      CLIENT_KEY,
      counter({ failureCount: 11, waitUntil: at(30_000) }),
    );

    await expect(
      registration.begin({ clientKey: CLIENT, password: PASSWORD }),
    ).rejects.toBeInstanceOf(ThrottledError);

    expect(hasher.hashCalls).toEqual([]);
  });

  it('releases the reservation and rethrows when hashing fails (AC-5)', async () => {
    const { hasher, counters, registration } = setup();
    const failure = new Error('hash failed');
    hasher.hash = () => Promise.reject(failure);

    await expect(
      registration.begin({ clientKey: CLIENT, password: PASSWORD }),
    ).rejects.toBe(failure);

    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 0 });
  });
});

describe('AccountRegistration.create (AC-1, AC-6)', () => {
  it('inserts the user with the normalized email, the hash, the resolved time zone and termsAcceptedAt (AC-1, AC-6)', async () => {
    const { accounts, registration } = setup();
    const pending = await registration.begin({
      clientKey: CLIENT,
      password: PASSWORD,
    });

    await registration.create(pending, DETAILS, TX);

    expect(accounts.inserted).toHaveLength(1);
    const { user, tx } = accounts.inserted[0]!;
    expect(tx).toBe(TX);
    expect(user).toEqual({
      email: 'Ada@Example.COM',
      emailNormalized: 'ada@example.com',
      fullName: 'Ada Lovelace',
      passwordHash: `fake$${PASSWORD}`,
      emailVerifiedAt: null,
      timeZone: 'Europe/Kyiv',
      termsAcceptedAt: NOW,
      verificationEmailRequestedAt: NOW,
    });
    expect(user.passwordHash).not.toBe(PASSWORD);
  });

  it('starts the resend cooldown at the registration instant: verificationEmailRequestedAt equals termsAcceptedAt (US-01-14-api AC-2, D-01-32)', async () => {
    const { accounts, registration } = setup();
    const pending = await registration.begin({
      clientKey: CLIENT,
      password: PASSWORD,
    });

    await registration.create(
      pending,
      { ...DETAILS, termsAcceptedAt: at(5_000) },
      TX,
    );

    const { user } = accounts.inserted[0]!;
    expect(user.verificationEmailRequestedAt).toEqual(at(5_000));
    expect(user.verificationEmailRequestedAt).toEqual(user.termsAcceptedAt);
  });

  it.each([
    ['+02:00', 'a UTC-offset form'],
    [42, 'a number'],
    [undefined, 'missing'],
    ['Foo/Bar', 'an unknown name'],
  ])('stores UTC for the time zone %j (%s) (AC-6)', async (timeZone, _why) => {
    const { accounts, registration } = setup();
    const pending = await registration.begin({
      clientKey: CLIENT,
      password: PASSWORD,
    });

    const registered = await registration.create(
      pending,
      { ...DETAILS, timeZone },
      TX,
    );

    expect(accounts.inserted[0]!.user.timeZone).toBe('UTC');
    expect(registered.timeZone).toBe('UTC');
  });

  it('returns the resolved time zone it stored, for the weeks history (US-03-11-api AC-1, C2)', async () => {
    const { accounts, registration } = setup();
    const pending = await registration.begin({
      clientKey: CLIENT,
      password: PASSWORD,
    });

    const registered = await registration.create(pending, DETAILS, TX);

    expect(registered.timeZone).toBe('Europe/Kyiv');
    expect(registered.timeZone).toBe(accounts.inserted[0]!.user.timeZone);
  });

  it('creates a generation 0 session with newSessionTimes(termsAcceptedAt), then clears the throttle, and returns the result (AC-1)', async () => {
    const { log, sessions, counters, registration } = setup();
    const pending = await registration.begin({
      clientKey: CLIENT,
      password: PASSWORD,
    });
    log.length = 0;

    const registered = await registration.create(pending, DETAILS, TX);

    expect(sessions.created).toEqual([
      {
        userId: 'user-1',
        generation: 0,
        refreshTokenHash: 'refresh-hash',
        ...newSessionTimes(NOW),
      },
    ]);
    expect(log).toEqual([
      'insertUser',
      'create',
      'counter.lockById',
      'counter.save',
    ]);
    expect(log).not.toContain('counter.deleteByKey');
    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 0 });
    expect(registered).toEqual({
      userId: 'user-1',
      timeZone: 'Europe/Kyiv',
      session: {
        sessionId: 'session-1',
        refreshToken: 'refresh-token',
        times: newSessionTimes(NOW),
      },
    });
  });

  it('keeps the counted failure and writes no session when the email is taken (AC-3)', async () => {
    const { sessions, counters, registration, accounts } = setup();
    const taken = new EmailAlreadyRegisteredError();
    accounts.insertFailure = taken;
    const pending = await registration.begin({
      clientKey: CLIENT,
      password: PASSWORD,
    });

    await expect(registration.create(pending, DETAILS, TX)).rejects.toBe(taken);

    expect(sessions.created).toEqual([]);
    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });
  });
});

describe('AccountRegistration.issueCredentials (AC-1)', () => {
  it('issues a generation 0 token for the user and session and returns the four fields (AC-1)', async () => {
    const { tokens, registration } = setup();
    const registered = {
      userId: 'user-1',
      session: {
        sessionId: 'session-1',
        refreshToken: 'refresh-token',
        times: newSessionTimes(NOW),
      },
    };

    const credentials = await registration.issueCredentials(registered, NOW);

    expect(tokens.issued).toEqual([
      {
        claims: { userId: 'user-1', sessionId: 'session-1', generation: 0 },
        now: NOW,
      },
    ]);
    expect(credentials).toEqual({
      accessToken: 'token-0',
      accessTokenExpiresAt: at(900_000),
      refreshToken: 'refresh-token',
      sessionExpiresAt: newSessionTimes(NOW).absoluteExpiresAt,
    });
  });
});

describe('AccountRegistration.abandon (AC-5)', () => {
  it('puts the client counter back as it was (AC-5)', async () => {
    const { counters, registration } = setup();
    const pending = await registration.begin({
      clientKey: CLIENT,
      password: PASSWORD,
    });
    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });

    await registration.abandon(pending);

    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 0 });
  });

  it('never throws when the release fails (AC-5)', async () => {
    const { counters, registration } = setup();
    const pending = await registration.begin({
      clientKey: CLIENT,
      password: PASSWORD,
    });
    counters.lockByIdFailures = 1;

    await expect(registration.abandon(pending)).resolves.toBeUndefined();
  });
});
