import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  FakeAccountRepository,
  FakeEmailVerificationRepository,
  FakeEmailVerificationTokenGenerator,
  PassThroughUnitOfWork,
  RecordingEmailSender,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { IssueVerificationEmail } from './issue-verification-email.js';

const NOW = new Date('2026-03-10T12:00:00.000Z');
const DAY = 86_400_000;
const WEB = 'http://localhost:3000';

function setup() {
  const log: CallLog = [];
  const accounts = new FakeAccountRepository(log);
  accounts.profiles['user-1'] = {
    fullName: 'Ada',
    email: 'Ada@Example.test',
    emailVerifiedAt: null,
  };
  const verifications = new FakeEmailVerificationRepository(log);
  const tokens = new FakeEmailVerificationTokenGenerator();
  const sender = new RecordingEmailSender(log);
  const useCase = new IssueVerificationEmail(
    new PassThroughUnitOfWork(log),
    new FakeClock(NOW),
    accounts,
    verifications,
    tokens,
    sender,
    WEB,
  );
  return { log, accounts, verifications, tokens, sender, useCase };
}

describe('IssueVerificationEmail', () => {
  describe('an Unverified user (AC-1)', () => {
    it('stores the token in one transaction and sends only after commit (AC-1)', async () => {
      const { log, verifications, useCase } = setup();

      await expect(
        useCase.execute({ userId: 'user-1', locale: 'en' }),
      ).resolves.toBe('sent');

      expect(log).toEqual([
        'uow.begin',
        'findAccount',
        'issue',
        'uow.commit',
        'send',
      ]);
      expect(verifications.issued).toEqual([
        {
          userId: 'user-1',
          tokenHash: 'hash-1',
          expiresAt: new Date(NOW.getTime() + DAY),
          now: NOW,
        },
      ]);
    });

    it('sends one email to the stored address, never the raw token in the stored row (AC-1, AC-3)', async () => {
      const { sender, verifications, useCase } = setup();

      await useCase.execute({ userId: 'user-1', locale: 'en' });

      expect(sender.messages).toHaveLength(1);
      expect(sender.messages[0]!.to).toBe('Ada@Example.test');
      expect(sender.messages[0]!.subject).toBe('Confirm your email address');
      expect(sender.messages[0]!.text).toContain(
        `${WEB}/en/verify-email?token=token-1`,
      );
      expect(sender.messages[0]!.html).toContain(
        `${WEB}/en/verify-email?token=token-1`,
      );
      expect(JSON.stringify(verifications.issued)).not.toContain('token-1');
    });

    it('uses the event locale for the subject and the link (AC-1)', async () => {
      const { sender, useCase } = setup();

      await useCase.execute({ userId: 'user-1', locale: 'uk' });

      expect(sender.messages[0]!.subject).toBe(
        'Підтвердьте свою електронну адресу',
      );
      expect(sender.messages[0]!.text).toContain(
        `${WEB}/uk/verify-email?token=token-1`,
      );
    });

    it('lets a send error propagate unchanged after the token was committed (AC-1)', async () => {
      const { log, sender, useCase } = setup();
      const failure = new Error('smtp down for Ada@Example.test');
      sender.failure = failure;

      await expect(
        useCase.execute({ userId: 'user-1', locale: 'en' }),
      ).rejects.toBe(failure);

      expect(log).toEqual([
        'uow.begin',
        'findAccount',
        'issue',
        'uow.commit',
        'send',
      ]);
    });
  });

  describe('nothing to do (AC-2)', () => {
    it('skips a Verified user without a write or an email (AC-2)', async () => {
      const { log, accounts, verifications, sender, useCase } = setup();
      accounts.profiles['user-1'] = {
        fullName: 'Ada',
        email: 'ada@example.test',
        emailVerifiedAt: new Date('2026-01-01T00:00:00.000Z'),
      };

      await expect(
        useCase.execute({ userId: 'user-1', locale: 'en' }),
      ).resolves.toBe('skipped');

      expect(verifications.issued).toEqual([]);
      expect(sender.messages).toEqual([]);
      expect(log).not.toContain('issue');
      expect(log).not.toContain('send');
    });

    it('skips a missing user (AC-2)', async () => {
      const { verifications, sender, useCase } = setup();

      await expect(
        useCase.execute({ userId: 'nobody', locale: 'en' }),
      ).resolves.toBe('skipped');

      expect(verifications.issued).toEqual([]);
      expect(sender.messages).toEqual([]);
    });

    it('skips an empty user id without any lookup (AC-2)', async () => {
      const { log, verifications, sender, useCase } = setup();

      await expect(useCase.execute({ userId: '', locale: 'en' })).resolves.toBe(
        'skipped',
      );

      expect(log).not.toContain('findAccount');
      expect(verifications.issued).toEqual([]);
      expect(sender.messages).toEqual([]);
    });
  });
});
