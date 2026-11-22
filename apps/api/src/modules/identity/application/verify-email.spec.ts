import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  FakeAccountRepository,
  FakeEmailVerificationRepository,
  FakeEmailVerificationTokenGenerator,
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import {
  VerificationLinkExpiredError,
  VerificationLinkInvalidError,
} from '../domain/errors.js';
import { VerifyEmail } from './verify-email.js';

const NOW = new Date('2026-03-10T12:00:00.000Z');
const DAY = 86_400_000;

function setup() {
  const log: CallLog = [];
  const verifications = new FakeEmailVerificationRepository(log);
  const accounts = new FakeAccountRepository(log);
  const tokens = new FakeEmailVerificationTokenGenerator();
  const useCase = new VerifyEmail(
    new PassThroughUnitOfWork(log),
    new FakeClock(NOW),
    verifications,
    accounts,
    tokens,
  );
  return { log, verifications, accounts, tokens, useCase };
}

const valid = {
  id: 'token-row-1',
  userId: 'user-1',
  expiresAt: new Date(NOW.getTime() + DAY),
  consumedAt: null,
  invalidatedAt: null,
};

describe('VerifyEmail', () => {
  it('locks the row by hash, consumes it, then marks the email verified, in one transaction (AC-4)', async () => {
    const { log, verifications, accounts, useCase } = setup();
    verifications.stored = valid;

    await expect(useCase.execute({ token: 'sent-token' })).resolves.toEqual({
      userId: 'user-1',
    });

    expect(log).toEqual([
      'uow.begin',
      'findForUpdate',
      'consume',
      'markEmailVerified',
      'uow.commit',
    ]);
    expect(verifications.consumed).toEqual([{ id: 'token-row-1', now: NOW }]);
    expect(accounts.verified).toEqual([{ userId: 'user-1', now: NOW }]);
  });

  it('hashes the token exactly as sent, without trimming (AC-4, AC-5)', async () => {
    const { verifications, tokens, useCase } = setup();
    verifications.stored = valid;

    await useCase.execute({ token: ' Sent-Token ' });

    expect(tokens.hashed).toEqual([' Sent-Token ']);
    expect(verifications.lookups).toEqual(['hash: Sent-Token ']);
  });

  it('refuses an unknown token as invalid, without consuming or marking (AC-5)', async () => {
    const { verifications, accounts, useCase } = setup();

    await expect(useCase.execute({ token: 'x' })).rejects.toBeInstanceOf(
      VerificationLinkInvalidError,
    );

    expect(verifications.consumed).toEqual([]);
    expect(accounts.verified).toEqual([]);
  });

  it.each([
    ['consumed', { consumedAt: NOW }],
    ['invalidated', { invalidatedAt: NOW }],
  ])(
    'refuses a %s token as invalid, without consuming or marking (AC-4, AC-5)',
    async (_name, flag) => {
      const { verifications, accounts, useCase } = setup();
      verifications.stored = { ...valid, ...flag };

      await expect(useCase.execute({ token: 'x' })).rejects.toBeInstanceOf(
        VerificationLinkInvalidError,
      );

      expect(verifications.consumed).toEqual([]);
      expect(accounts.verified).toEqual([]);
    },
  );

  it('refuses an unused token at its expiry instant as expired, without consuming or marking (AC-5)', async () => {
    const { verifications, accounts, useCase } = setup();
    verifications.stored = { ...valid, expiresAt: NOW };

    await expect(useCase.execute({ token: 'x' })).rejects.toBeInstanceOf(
      VerificationLinkExpiredError,
    );

    expect(verifications.consumed).toEqual([]);
    expect(accounts.verified).toEqual([]);
  });

  it('treats a lost conditional consume as invalid and does not mark the email (AC-6)', async () => {
    const { verifications, accounts, useCase } = setup();
    verifications.stored = valid;
    verifications.consumeResult = false;

    await expect(useCase.execute({ token: 'x' })).rejects.toBeInstanceOf(
      VerificationLinkInvalidError,
    );

    expect(accounts.verified).toEqual([]);
  });
});
