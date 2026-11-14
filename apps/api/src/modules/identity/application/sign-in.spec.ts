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
import { SIGN_IN_TEST_POLICY } from '../../../../test/support/throttle-policy.js';
import type { CounterState } from '../domain/attempt-counter.js';
import { InvalidCredentialsError, ThrottledError } from '../domain/errors.js';
import type { CounterKey } from './attempt-counter-repository.js';
import { AttemptThrottle } from './attempt-throttle.js';
import { SignIn } from './sign-in.js';

const NOW = new Date('2026-01-01T00:00:00.000Z');
const at = (ms: number): Date => new Date(NOW.getTime() + ms);
const CLIENT = '203.0.113.7';
const accountKey = (email: string): CounterKey => ({
  policy: 'sign_in',
  scope: 'account',
  keyHash: `h:${email}`,
});
const CLIENT_KEY: CounterKey = {
  policy: 'sign_in',
  scope: 'client',
  keyHash: `h:${CLIENT}`,
};
const counter = (overrides: Partial<CounterState> = {}): CounterState => ({
  failureCount: 0,
  lastFailureAt: NOW,
  waitUntil: NOW,
  expiresAt: at(900_000),
  ...overrides,
});
const WRITES = [
  'advance',
  'revokeOpen',
  'create',
  'issue',
  'needsRehash',
  'hash',
];

function setup(storedPassword: string | null = 'pw') {
  const log: CallLog = [];
  const hasher = new FakePasswordHasher(log);
  const accounts = new FakeAccountRepository(log, {
    'user@example.com': {
      userId: 'user-1',
      passwordHash: storedPassword === null ? null : `fake$${storedPassword}`,
    },
  });
  const sessions = new FakeSessionRepository(log);
  const tokens = new FakeAccessTokenIssuer(log);
  const unitOfWork = new PassThroughUnitOfWork(log);
  const counters = new FakeAttemptCounterRepository(log);
  const keyHasher = new FakeThrottleKeyHasher();
  const signIn = new SignIn(
    unitOfWork,
    new FakeClock(NOW),
    accounts,
    sessions,
    hasher,
    tokens,
    new FakeRefreshTokenGenerator(),
    new AttemptThrottle(unitOfWork, counters, keyHasher),
    SIGN_IN_TEST_POLICY,
  );
  return {
    log,
    hasher,
    accounts,
    sessions,
    tokens,
    counters,
    keyHasher,
    signIn,
  };
}

/** Rebuilds which logged names ran between `uow.begin` and `uow.commit`. */
function insideTransaction(log: CallLog, name: string): boolean {
  let open = false;
  for (const entry of log) {
    if (entry === 'uow.begin') open = true;
    else if (entry === 'uow.commit') open = false;
    else if (entry === name) return open;
  }
  throw new Error(`${name} was not called`);
}

describe('SignIn', () => {
  describe('success', () => {
    it('looks the account up by the normalized email (AC-1)', async () => {
      const { accounts, signIn } = setup();

      await signIn.execute({
        clientKey: CLIENT,
        email: '  User@Example.COM  ',
        password: 'pw',
      });

      expect(accounts.lookups).toEqual(['user@example.com']);
    });

    it('verifies exactly once, against the stored hash (AC-1)', async () => {
      const { hasher, signIn } = setup();

      await signIn.execute({
        clientKey: CLIENT,
        email: 'user@example.com',
        password: 'pw',
      });

      expect(hasher.verifyCalls).toEqual([{ hash: 'fake$pw', password: 'pw' }]);
    });

    it('advances the generation with the verified hash and no rehash (AC-1, F11)', async () => {
      const { accounts, signIn } = setup();

      await signIn.execute({
        clientKey: CLIENT,
        email: 'user@example.com',
        password: 'pw',
      });

      expect(accounts.advances).toEqual([
        { userId: 'user-1', verifiedHash: 'fake$pw', rehash: null },
      ]);
    });

    it('advances, revokes and creates in that order inside one transaction (AC-1, AC-3)', async () => {
      const { log, signIn } = setup();

      await signIn.execute({
        clientKey: CLIENT,
        email: 'user@example.com',
        password: 'pw',
      });

      const order = log.filter((entry) =>
        ['advance', 'revokeOpen', 'create'].includes(entry),
      );
      expect(order).toEqual(['advance', 'revokeOpen', 'create']);
      for (const write of order)
        expect(insideTransaction(log, write)).toBe(true);
      const between = log.slice(log.indexOf('advance'), log.indexOf('create'));
      expect(between).not.toContain('uow.commit');
    });

    it('creates the session row with the new generation, the refresh hash and the 30-day deadline (AC-1, BR-003)', async () => {
      const { accounts, sessions, signIn } = setup();
      accounts.nextGeneration = 7;

      await signIn.execute({
        clientKey: CLIENT,
        email: 'user@example.com',
        password: 'pw',
      });

      expect(sessions.revoked).toEqual([{ userId: 'user-1', now: NOW }]);
      expect(sessions.created).toEqual([
        {
          userId: 'user-1',
          generation: 7,
          refreshTokenHash: 'refresh-hash',
          createdAt: NOW,
          absoluteExpiresAt: new Date('2026-01-31T00:00:00.000Z'),
          lastActivityAt: NOW,
        },
      ]);
    });

    it('issues the access token after commit with the returned generation and returns the expiries (AC-1)', async () => {
      const { log, accounts, tokens, signIn } = setup();
      accounts.nextGeneration = 7;

      const result = await signIn.execute({
        clientKey: CLIENT,
        email: 'user@example.com',
        password: 'pw',
      });

      expect(tokens.issued).toEqual([
        {
          claims: { userId: 'user-1', sessionId: 'session-1', generation: 7 },
          now: NOW,
        },
      ]);
      expect(insideTransaction(log, 'issue')).toBe(false);
      expect(log.indexOf('issue')).toBeGreaterThan(
        log.lastIndexOf('uow.commit') - 1,
      );
      expect(result).toEqual({
        accessToken: 'token-7',
        accessTokenExpiresAt: new Date('2026-01-01T00:15:00.000Z'),
        refreshToken: 'refresh-token',
        sessionExpiresAt: new Date('2026-01-31T00:00:00.000Z'),
      });
    });

    it('verifies outside any transaction, before the write transaction (AC-1)', async () => {
      const { log, signIn } = setup();

      await signIn.execute({
        clientKey: CLIENT,
        email: 'user@example.com',
        password: 'pw',
      });

      expect(insideTransaction(log, 'verify')).toBe(false);
      expect(log.indexOf('verify')).toBeLessThan(log.indexOf('advance'));
    });
  });

  describe('rehash', () => {
    it('passes a new hash to the transaction when the stored one needs it (AC-1, ADR-009)', async () => {
      const { log, hasher, accounts, signIn } = setup();
      hasher.rehashNeeded = true;

      await signIn.execute({
        clientKey: CLIENT,
        email: 'user@example.com',
        password: 'pw',
      });

      expect(hasher.hashCalls).toEqual(['pw']);
      expect(insideTransaction(log, 'hash')).toBe(false);
      expect(accounts.advances).toEqual([
        { userId: 'user-1', verifiedHash: 'fake$pw', rehash: 'fake$pw' },
      ]);
    });

    it('does not hash again when the stored hash is current (AC-1)', async () => {
      const { hasher, signIn } = setup();

      await signIn.execute({
        clientKey: CLIENT,
        email: 'user@example.com',
        password: 'pw',
      });

      expect(hasher.hashCalls).toEqual([]);
    });
  });

  describe('password is never altered (AC-5, PWD-02)', () => {
    it('hands the exact password to verify and hash', async () => {
      const { hasher, signIn } = setup('  x ');
      hasher.rehashNeeded = true;

      await signIn.execute({
        clientKey: CLIENT,
        email: 'user@example.com',
        password: '  x ',
      });

      expect(hasher.verifyCalls).toEqual([
        { hash: 'fake$  x ', password: '  x ' },
      ]);
      expect(hasher.hashCalls).toEqual(['  x ']);
    });
  });

  describe('failure is one indistinguishable error (AC-2, BR-005, C1)', () => {
    it.each([
      [
        'an unknown email',
        'nobody@example.com',
        'pw',
        'pw',
        'dummy$never-matches',
      ],
      ['a wrong password', 'user@example.com', 'wrong', 'pw', 'fake$pw'],
    ])(
      'verifies once and throws for %s',
      async (_name, email, password, stored, expectedHash) => {
        const { log, hasher, signIn } = setup(stored);

        await expect(
          signIn.execute({ clientKey: CLIENT, email, password }),
        ).rejects.toBeInstanceOf(InvalidCredentialsError);

        expect(hasher.verifyCalls).toEqual([{ hash: expectedHash, password }]);
        for (const name of WRITES) expect(log).not.toContain(name);
      },
    );

    it('verifies once against the dummy hash for an account without a password (AC-2)', async () => {
      const { log, hasher, signIn } = setup(null);

      await expect(
        signIn.execute({
          clientKey: CLIENT,
          email: 'user@example.com',
          password: 'pw',
        }),
      ).rejects.toBeInstanceOf(InvalidCredentialsError);

      expect(hasher.verifyCalls).toEqual([
        { hash: 'dummy$never-matches', password: 'pw' },
      ]);
      for (const name of WRITES) expect(log).not.toContain(name);
    });
  });

  describe('F11: the hash changed after the verify', () => {
    it('throws InvalidCredentialsError and revokes, creates and issues nothing', async () => {
      const { log, accounts, signIn } = setup();
      accounts.nextGeneration = null;

      await expect(
        signIn.execute({
          clientKey: CLIENT,
          email: 'user@example.com',
          password: 'pw',
        }),
      ).rejects.toBeInstanceOf(InvalidCredentialsError);

      expect(accounts.advances).toHaveLength(1);
      for (const name of ['revokeOpen', 'create', 'issue']) {
        expect(log).not.toContain(name);
      }
    });
  });

  describe('throttle (US-01-12-api)', () => {
    const KNOWN = 'user@example.com';
    const UNKNOWN = 'nobody@example.com';

    it('reserves before any lookup, from the normalized email and the client key (AC-1, AC-4)', async () => {
      const { log, keyHasher, signIn } = setup();

      await signIn.execute({
        clientKey: CLIENT,
        email: '  User@Example.COM  ',
        password: 'pw',
      });

      expect([...keyHasher.inputs].sort()).toEqual([CLIENT, KNOWN].sort());
      expect(log.indexOf('counter.lockOrCreate')).toBeGreaterThanOrEqual(0);
      expect(log.indexOf('counter.lockOrCreate')).toBeLessThan(
        log.indexOf('findCredentials'),
      );
    });

    it.each([
      ['a known email', KNOWN],
      ['an unknown email', UNKNOWN],
    ])(
      'refuses %s in a wait with no lookup, no verify and no hash (AC-4)',
      async (_name, email) => {
        const { log, hasher, counters, signIn } = setup();
        counters.seed(
          accountKey(email),
          counter({ failureCount: 6, waitUntil: at(30_000) }),
        );

        await expect(
          signIn.execute({ clientKey: CLIENT, email, password: 'pw' }),
        ).rejects.toMatchObject({
          name: 'ThrottledError',
          scope: 'account',
          failureCount: 6,
          retryAfterSeconds: 30,
        });

        expect(hasher.verifyCalls).toEqual([]);
        expect(hasher.hashCalls).toEqual([]);
        for (const name of ['findCredentials', 'verify', 'hash', ...WRITES]) {
          expect(log).not.toContain(name);
        }
        expect(log).not.toContain('counter.lockById');
      },
    );

    it('answers a known and an unknown email with equal errors (AC-4, BR-005)', async () => {
      const errors: ThrottledError[] = [];
      for (const email of [KNOWN, UNKNOWN]) {
        const { counters, signIn } = setup();
        counters.seed(
          accountKey(email),
          counter({ failureCount: 9, waitUntil: at(240_000) }),
        );
        errors.push(
          await signIn
            .execute({ clientKey: CLIENT, email, password: 'pw' })
            .then(
              () => {
                throw new Error('expected a refusal');
              },
              (error: unknown) => error as ThrottledError,
            ),
        );
      }

      const [known, unknown] = errors;
      expect(known).toBeInstanceOf(ThrottledError);
      expect(unknown).toBeInstanceOf(ThrottledError);
      expect({
        scope: known!.scope,
        failureCount: known!.failureCount,
        retryAfterSeconds: known!.retryAfterSeconds,
      }).toEqual({
        scope: unknown!.scope,
        failureCount: unknown!.failureCount,
        retryAfterSeconds: unknown!.retryAfterSeconds,
      });
    });

    it('refuses a client in a wait the same way, even for the right password (AC-2)', async () => {
      const { log, hasher, counters, signIn } = setup();
      counters.seed(
        CLIENT_KEY,
        counter({ failureCount: 21, waitUntil: at(30_000) }),
      );

      await expect(
        signIn.execute({ clientKey: CLIENT, email: KNOWN, password: 'pw' }),
      ).rejects.toMatchObject({ scope: 'client', retryAfterSeconds: 30 });

      expect(hasher.verifyCalls).toEqual([]);
      expect(log).not.toContain('findCredentials');
    });

    it.each([
      ['a wrong password', KNOWN, 'wrong'],
      ['an unknown email', UNKNOWN, 'pw'],
    ])(
      'verifies exactly once and keeps the reservation as the failure for %s (AC-1, A2)',
      async (_name, email, password) => {
        const { log, hasher, counters, signIn } = setup();

        await expect(
          signIn.execute({ clientKey: CLIENT, email, password }),
        ).rejects.toBeInstanceOf(InvalidCredentialsError);

        expect(hasher.verifyCalls).toHaveLength(1);
        expect(counters.row(accountKey(email))?.failureCount).toBe(1);
        expect(counters.row(CLIENT_KEY)?.failureCount).toBe(1);
        expect(log).not.toContain('counter.lockById');
        expect(log).not.toContain('counter.deleteByKey');
      },
    );

    it('keeps the reservation when the conditional update misses (AC-1, F11)', async () => {
      const { log, accounts, counters, signIn } = setup();
      accounts.nextGeneration = null;

      await expect(
        signIn.execute({ clientKey: CLIENT, email: KNOWN, password: 'pw' }),
      ).rejects.toBeInstanceOf(InvalidCredentialsError);

      expect(counters.row(accountKey(KNOWN))?.failureCount).toBe(1);
      expect(counters.row(CLIENT_KEY)?.failureCount).toBe(1);
      expect(log).not.toContain('counter.lockById');
    });

    it('on success deletes the account counter and releases the client reservation inside the sign-in transaction (AC-3, C3)', async () => {
      const { log, counters, signIn } = setup();
      const previousClient = counter({
        failureCount: 3,
        lastFailureAt: at(-60_000),
        waitUntil: at(-60_000),
        expiresAt: at(840_000),
      });
      counters.seed(accountKey(KNOWN), counter({ failureCount: 2 }));
      counters.seed(CLIENT_KEY, previousClient);

      await signIn.execute({ clientKey: CLIENT, email: KNOWN, password: 'pw' });

      expect(counters.row(accountKey(KNOWN))).toBeUndefined();
      expect(counters.row(CLIENT_KEY)).toMatchObject(previousClient);
      const writeOrder = [
        log.indexOf('advance'),
        log.indexOf('revokeOpen'),
        log.indexOf('create'),
        log.indexOf('counter.deleteByKey'),
        log.indexOf('counter.lockById'),
        log.lastIndexOf('counter.save'),
      ];
      expect(writeOrder).toEqual([...writeOrder].sort((a, b) => a - b));
      expect(writeOrder.every((index) => index >= 0)).toBe(true);
      const insideOneTransaction = log.slice(writeOrder[0], writeOrder[5]);
      expect(insideOneTransaction).not.toContain('uow.commit');
    });

    it('releases both reservations and rethrows when something else fails before commit (AC-7)', async () => {
      const { log, sessions, counters, signIn } = setup();
      counters.seed(accountKey(KNOWN), counter({ failureCount: 2 }));
      vi.spyOn(sessions, 'create').mockRejectedValue(new Error('db down'));

      await expect(
        signIn.execute({ clientKey: CLIENT, email: KNOWN, password: 'pw' }),
      ).rejects.toThrow('db down');

      expect(counters.row(accountKey(KNOWN))).toMatchObject(
        counter({ failureCount: 2 }),
      );
      expect(counters.row(CLIENT_KEY)).toMatchObject(counter());
      expect(log).toContain('counter.lockById');
    });

    it('rethrows the original error when the release itself fails (AC-7)', async () => {
      const { sessions, counters, signIn } = setup();
      vi.spyOn(sessions, 'create').mockRejectedValue(new Error('db down'));
      counters.lockByIdFailures = 2;

      await expect(
        signIn.execute({ clientKey: CLIENT, email: KNOWN, password: 'pw' }),
      ).rejects.toThrow('db down');

      // Both scopes were attempted: the two failures were consumed.
      expect(counters.lockByIdFailures).toBe(0);
    });

    it('does not release when a failure comes after the success transaction committed (AC-7)', async () => {
      const { log, tokens, counters, signIn } = setup();
      const previousClient = counter({ failureCount: 3 });
      counters.seed(CLIENT_KEY, previousClient);
      vi.spyOn(tokens, 'issue').mockRejectedValue(new Error('signing failed'));

      await expect(
        signIn.execute({ clientKey: CLIENT, email: KNOWN, password: 'pw' }),
      ).rejects.toThrow('signing failed');

      expect(log.filter((entry) => entry === 'counter.lockById')).toHaveLength(
        1,
      );
      expect(counters.row(CLIENT_KEY)).toMatchObject(previousClient);
    });

    it('does not release a refused attempt and never changes a counter (AC-7a)', async () => {
      const { log, counters, signIn } = setup();
      const wait = counter({ failureCount: 6, waitUntil: at(30_000) });
      const row = counters.seed(accountKey(KNOWN), wait);

      await expect(
        signIn.execute({ clientKey: CLIENT, email: KNOWN, password: 'pw' }),
      ).rejects.toBeInstanceOf(ThrottledError);

      expect(counters.row(accountKey(KNOWN))).toEqual(row);
      expect(log).not.toContain('counter.save');
      expect(log).not.toContain('counter.lockById');
    });
  });
});
