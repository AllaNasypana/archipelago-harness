import { vi } from 'vitest';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import { FakePasswordHasher } from '../../../../test/support/fake-password-hasher.js';
import {
  FakeAccountRepository,
  FakeAttemptCounterRepository,
  FakeEmailVerificationTokenGenerator,
  FakePasswordResetTokenRepository,
  FakeSessionRepository,
  FakeThrottleKeyHasher,
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { SIGN_IN_TEST_POLICY } from '../../../../test/support/throttle-policy.js';
import {
  PasswordResetLinkExpiredError,
  PasswordResetLinkInvalidError,
} from '../domain/errors.js';
import type { CounterState } from '../domain/attempt-counter.js';
import type { StoredPasswordResetToken } from './password-reset-token-repository.js';
import { AttemptThrottle } from './attempt-throttle.js';
import { ConfirmPasswordReset } from './confirm-password-reset.js';

const NOW = new Date('2026-03-10T12:00:00.000Z');
const HALF_HOUR = 1_800_000;
const EMAIL = 'ada@example.com';

function setup() {
  const log: CallLog = [];
  const clock = new FakeClock(NOW);
  const unitOfWork = new PassThroughUnitOfWork(log);
  const resets = new FakePasswordResetTokenRepository(log);
  const accounts = new FakeAccountRepository(log);
  accounts.resetEmail = EMAIL;
  const sessions = new FakeSessionRepository(log);
  const hasher = new FakePasswordHasher(log);
  const tokens = new FakeEmailVerificationTokenGenerator();
  const counters = new FakeAttemptCounterRepository(log);
  const throttle = new AttemptThrottle(
    unitOfWork,
    counters,
    new FakeThrottleKeyHasher(),
  );
  const now = vi.spyOn(clock, 'now');
  const useCase = new ConfirmPasswordReset(
    unitOfWork,
    clock,
    resets,
    accounts,
    sessions,
    hasher,
    tokens,
    throttle,
    SIGN_IN_TEST_POLICY,
  );
  return {
    log,
    now,
    resets,
    accounts,
    sessions,
    hasher,
    tokens,
    counters,
    useCase,
  };
}

const valid: StoredPasswordResetToken = {
  id: 'token-row-1',
  userId: 'user-1',
  expiresAt: new Date(NOW.getTime() + HALF_HOUR),
  consumedAt: null,
  invalidatedAt: null,
};

const counterState = (failureCount: number): CounterState => ({
  failureCount,
  lastFailureAt: NOW,
  waitUntil: NOW,
  expiresAt: new Date(NOW.getTime() + 900_000),
});

const command = { token: 'sent-token', password: 'Abcdef1!' };

/** Scripts both reads with the same row, as for an uncontended request. */
function withToken(
  resets: FakePasswordResetTokenRepository,
  row: StoredPasswordResetToken | null,
) {
  resets.found = row;
  resets.stored = row;
}

describe('ConfirmPasswordReset (US-01-10-api)', () => {
  describe('success', () => {
    it('checks the token, hashes outside any transaction, then consumes, resets, revokes and clears in one (AC-1, U1)', async () => {
      const { log, resets, accounts, hasher, useCase } = setup();
      withToken(resets, valid);

      await expect(useCase.execute(command)).resolves.toEqual({
        userId: 'user-1',
      });

      expect(log).toEqual([
        'uow.begin',
        'find',
        'uow.commit',
        'hash',
        'uow.begin',
        'findForUpdate',
        'consume',
        'resetPassword',
        'revokeOpen',
        'counter.deleteByKey',
        'uow.commit',
      ]);
      expect(hasher.hashCalls).toEqual(['Abcdef1!']);
      expect(resets.consumed).toEqual([{ id: 'token-row-1', now: NOW }]);
      expect(accounts.resets).toEqual([
        { userId: 'user-1', passwordHash: 'fake$Abcdef1!', now: NOW },
      ]);
    });

    it('hashes the token as sent, without trimming, and uses that hash for both reads (AC-1, U2)', async () => {
      const { resets, tokens, useCase } = setup();
      withToken(resets, valid);

      await useCase.execute({ token: ' Sent-Token ', password: 'Abcdef1!' });

      expect(tokens.hashed).toEqual([' Sent-Token ']);
      expect(resets.lookups).toEqual(['hash: Sent-Token ']);
      expect(resets.lockedLookups).toEqual(['hash: Sent-Token ']);
    });

    it('never compares the new password with the current hash, so reuse is allowed (AC-1, U3, RESET-04)', async () => {
      const { resets, hasher, useCase } = setup();
      withToken(resets, valid);

      await useCase.execute(command);

      expect(hasher.verifyCalls).toEqual([]);
      expect(hasher.needsRehashCalls).toBe(0);
    });

    it('reads the clock exactly once, so every decision and write shares one instant (AC-1, U4, F2)', async () => {
      const { resets, now, useCase } = setup();
      withToken(resets, valid);

      await useCase.execute(command);

      expect(now).toHaveBeenCalledTimes(1);
    });

    it('treats a token 1 ms before its expiry as valid at the lock too (AC-4)', async () => {
      const { resets, useCase } = setup();
      withToken(resets, {
        ...valid,
        expiresAt: new Date(NOW.getTime() + 1),
      });

      await expect(useCase.execute(command)).resolves.toEqual({
        userId: 'user-1',
      });
    });
  });

  describe('sessions (AC-2)', () => {
    it('revokes the open sessions at now after the password is reset, issuing none (AC-2, U5)', async () => {
      const { log, resets, sessions, useCase } = setup();
      withToken(resets, valid);

      await useCase.execute(command);

      expect(sessions.revoked).toEqual([{ userId: 'user-1', now: NOW }]);
      expect(sessions.created).toEqual([]);
      expect(log.indexOf('revokeOpen')).toBeGreaterThan(
        log.indexOf('resetPassword'),
      );
      expect(log).not.toContain('create');
    });
  });

  describe('the sign-in throttle (AC-3)', () => {
    it('deletes only the sign_in account counter of the returned normalized email (AC-3, U6)', async () => {
      const { resets, counters, useCase } = setup();
      withToken(resets, valid);
      const key = (
        policy: string,
        scope: 'account' | 'client',
        hash: string,
      ) => ({
        policy,
        scope,
        keyHash: hash,
      });
      counters.seed(key('sign_in', 'account', `h:${EMAIL}`), counterState(3));
      counters.seed(key('sign_in', 'client', 'h:203.0.113.7'), counterState(2));
      counters.seed(
        key('password_reset', 'account', `h:${EMAIL}`),
        counterState(1),
      );
      counters.seed(
        key('verification_resend', 'account', `h:${EMAIL}`),
        counterState(1),
      );
      counters.seed(
        key('sign_in', 'account', 'h:other@example.com'),
        counterState(1),
      );

      await useCase.execute(command);

      expect(
        counters.row(key('sign_in', 'account', `h:${EMAIL}`)),
      ).toBeUndefined();
      for (const kept of [
        key('sign_in', 'client', 'h:203.0.113.7'),
        key('password_reset', 'account', `h:${EMAIL}`),
        key('verification_resend', 'account', `h:${EMAIL}`),
        key('sign_in', 'account', 'h:other@example.com'),
      ]) {
        expect(counters.row(kept)).toBeDefined();
      }
    });
  });

  describe('a token that is already bad on arrival (AC-4, F1)', () => {
    const past = new Date(NOW.getTime() - 1);
    const refused: [string, StoredPasswordResetToken | null, unknown][] = [
      ['unknown', null, PasswordResetLinkInvalidError],
      [
        'consumed',
        { ...valid, consumedAt: past },
        PasswordResetLinkInvalidError,
      ],
      [
        'superseded with a future expiry',
        { ...valid, invalidatedAt: past },
        PasswordResetLinkInvalidError,
      ],
      [
        'superseded with a past expiry',
        { ...valid, invalidatedAt: past, expiresAt: past },
        PasswordResetLinkInvalidError,
      ],
      [
        'expired exactly at now',
        { ...valid, expiresAt: NOW },
        PasswordResetLinkExpiredError,
      ],
    ];

    it.each(refused)(
      'refuses a token that is %s before any hash is computed and writes nothing (AC-4, U7)',
      async (_name, row, error) => {
        const { log, resets, hasher, useCase } = setup();
        withToken(resets, row);

        await expect(useCase.execute(command)).rejects.toBeInstanceOf(
          error as typeof Error,
        );

        expect(hasher.hashCalls).toEqual([]);
        expect(log.slice(0, 2)).toEqual(['uow.begin', 'find']);
        for (const forbidden of [
          'hash',
          'findForUpdate',
          'consume',
          'resetPassword',
          'revokeOpen',
          'counter.deleteByKey',
        ]) {
          expect(log).not.toContain(forbidden);
        }
      },
    );

    it('answers the expired error only for the expired case (AC-4, U7)', async () => {
      const { resets, useCase } = setup();
      withToken(resets, { ...valid, expiresAt: NOW });

      const error: unknown = await useCase.execute(command).catch((e) => e);

      expect(error).toBeInstanceOf(PasswordResetLinkExpiredError);
      expect(error).not.toBeInstanceOf(PasswordResetLinkInvalidError);
    });
  });

  describe('a race lost after the pre-check (AC-6, F1)', () => {
    const consumedAt = new Date(NOW.getTime() - 1);

    function expectNothingWritten(log: CallLog) {
      for (const forbidden of [
        'resetPassword',
        'revokeOpen',
        'counter.deleteByKey',
      ]) {
        expect(log).not.toContain(forbidden);
      }
    }

    it('refuses as invalid when the locked read sees the token consumed, after hashing once (AC-6, U6a)', async () => {
      const { log, resets, hasher, useCase } = setup();
      resets.found = valid;
      resets.stored = { ...valid, consumedAt };

      await expect(useCase.execute(command)).rejects.toBeInstanceOf(
        PasswordResetLinkInvalidError,
      );

      expect(hasher.hashCalls).toEqual(['Abcdef1!']);
      expect(resets.consumed).toEqual([]);
      expectNothingWritten(log);
    });

    it('refuses as invalid when the conditional consume loses, after hashing once (AC-6, U6b)', async () => {
      const { log, resets, hasher, useCase } = setup();
      withToken(resets, valid);
      resets.consumeResult = false;

      await expect(useCase.execute(command)).rejects.toBeInstanceOf(
        PasswordResetLinkInvalidError,
      );

      expect(hasher.hashCalls).toEqual(['Abcdef1!']);
      expectNothingWritten(log);
    });

    it('refuses as expired when the token expired between the two reads of the same instant (AC-4, AC-6)', async () => {
      const { log, resets, useCase } = setup();
      resets.found = valid;
      resets.stored = { ...valid, expiresAt: NOW };

      await expect(useCase.execute(command)).rejects.toBeInstanceOf(
        PasswordResetLinkExpiredError,
      );

      expectNothingWritten(log);
    });
  });
});
