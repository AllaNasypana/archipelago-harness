import { FakeClock } from '../../../../test/support/fake-clock.js';
import { FakePasswordHasher } from '../../../../test/support/fake-password-hasher.js';
import {
  FakeAccessTokenIssuer,
  FakeAccountRepository,
  FakeRefreshTokenGenerator,
  FakeSessionRepository,
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { InvalidCredentialsError } from '../domain/errors.js';
import { SignIn } from './sign-in.js';

const NOW = new Date('2026-01-01T00:00:00.000Z');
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
  const signIn = new SignIn(
    new PassThroughUnitOfWork(log),
    new FakeClock(NOW),
    accounts,
    sessions,
    hasher,
    tokens,
    new FakeRefreshTokenGenerator(),
  );
  return { log, hasher, accounts, sessions, tokens, signIn };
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

      await signIn.execute({ email: '  User@Example.COM  ', password: 'pw' });

      expect(accounts.lookups).toEqual(['user@example.com']);
    });

    it('verifies exactly once, against the stored hash (AC-1)', async () => {
      const { hasher, signIn } = setup();

      await signIn.execute({ email: 'user@example.com', password: 'pw' });

      expect(hasher.verifyCalls).toEqual([{ hash: 'fake$pw', password: 'pw' }]);
    });

    it('advances the generation with the verified hash and no rehash (AC-1, F11)', async () => {
      const { accounts, signIn } = setup();

      await signIn.execute({ email: 'user@example.com', password: 'pw' });

      expect(accounts.advances).toEqual([
        { userId: 'user-1', verifiedHash: 'fake$pw', rehash: null },
      ]);
    });

    it('advances, revokes and creates in that order inside one transaction (AC-1, AC-3)', async () => {
      const { log, signIn } = setup();

      await signIn.execute({ email: 'user@example.com', password: 'pw' });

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

      await signIn.execute({ email: 'user@example.com', password: 'pw' });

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

      await signIn.execute({ email: 'user@example.com', password: 'pw' });

      expect(insideTransaction(log, 'verify')).toBe(false);
      expect(log.indexOf('verify')).toBeLessThan(log.indexOf('advance'));
    });
  });

  describe('rehash', () => {
    it('passes a new hash to the transaction when the stored one needs it (AC-1, ADR-009)', async () => {
      const { log, hasher, accounts, signIn } = setup();
      hasher.rehashNeeded = true;

      await signIn.execute({ email: 'user@example.com', password: 'pw' });

      expect(hasher.hashCalls).toEqual(['pw']);
      expect(insideTransaction(log, 'hash')).toBe(false);
      expect(accounts.advances).toEqual([
        { userId: 'user-1', verifiedHash: 'fake$pw', rehash: 'fake$pw' },
      ]);
    });

    it('does not hash again when the stored hash is current (AC-1)', async () => {
      const { hasher, signIn } = setup();

      await signIn.execute({ email: 'user@example.com', password: 'pw' });

      expect(hasher.hashCalls).toEqual([]);
    });
  });

  describe('password is never altered (AC-5, PWD-02)', () => {
    it('hands the exact password to verify and hash', async () => {
      const { hasher, signIn } = setup('  x ');
      hasher.rehashNeeded = true;

      await signIn.execute({ email: 'user@example.com', password: '  x ' });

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
          signIn.execute({ email, password }),
        ).rejects.toBeInstanceOf(InvalidCredentialsError);

        expect(hasher.verifyCalls).toEqual([{ hash: expectedHash, password }]);
        for (const name of WRITES) expect(log).not.toContain(name);
      },
    );

    it('verifies once against the dummy hash for an account without a password (AC-2)', async () => {
      const { log, hasher, signIn } = setup(null);

      await expect(
        signIn.execute({ email: 'user@example.com', password: 'pw' }),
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
        signIn.execute({ email: 'user@example.com', password: 'pw' }),
      ).rejects.toBeInstanceOf(InvalidCredentialsError);

      expect(accounts.advances).toHaveLength(1);
      for (const name of ['revokeOpen', 'create', 'issue']) {
        expect(log).not.toContain(name);
      }
    });
  });
});
