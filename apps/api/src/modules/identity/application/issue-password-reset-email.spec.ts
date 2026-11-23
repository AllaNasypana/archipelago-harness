import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  FakeAccountRepository,
  FakeEmailVerificationTokenGenerator,
  FakePasswordResetTokenRepository,
  PassThroughUnitOfWork,
  RecordingEmailSender,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { IssuePasswordResetEmail } from './issue-password-reset-email.js';

const NOW = new Date('2026-03-10T12:00:00.000Z');
const WEB = 'http://localhost:3000';

function setup(
  emailVerifiedAt: Date | null = new Date('2026-01-01T00:00:00.000Z'),
) {
  const log: CallLog = [];
  const accounts = new FakeAccountRepository(log);
  accounts.profiles['user-1'] = {
    fullName: 'Ada',
    email: 'Ada@Example.test',
    emailVerifiedAt,
  };
  const resets = new FakePasswordResetTokenRepository(log);
  const sender = new RecordingEmailSender(log);
  const useCase = new IssuePasswordResetEmail(
    new PassThroughUnitOfWork(log),
    new FakeClock(NOW),
    accounts,
    resets,
    new FakeEmailVerificationTokenGenerator(),
    sender,
    WEB,
  );
  return { log, accounts, resets, sender, useCase };
}

describe('IssuePasswordResetEmail', () => {
  describe('an existing user (AC-3)', () => {
    it('stores the token hash with a 1800 s expiry in one transaction and sends only after commit (AC-3)', async () => {
      const { log, resets, useCase } = setup();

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
      expect(resets.issued).toEqual([
        {
          userId: 'user-1',
          tokenHash: 'hash-1',
          expiresAt: new Date(NOW.getTime() + 1_800_000),
          now: NOW,
        },
      ]);
    });

    it('sends one email to the stored address with the reset link, and never keeps the raw token in the stored row (AC-3)', async () => {
      const { sender, resets, useCase } = setup();

      await useCase.execute({ userId: 'user-1', locale: 'en' });

      expect(sender.messages).toHaveLength(1);
      expect(sender.messages[0]!.to).toBe('Ada@Example.test');
      expect(sender.messages[0]!.subject).toBe('Reset your password');
      expect(sender.messages[0]!.text).toContain(
        `${WEB}/en/reset-password?token=token-1`,
      );
      expect(sender.messages[0]!.html).toContain(
        `${WEB}/en/reset-password?token=token-1`,
      );
      expect(JSON.stringify(resets.issued)).not.toContain('token-1');
    });

    it('uses the event locale for the subject and the link (AC-3)', async () => {
      const { sender, useCase } = setup();

      await useCase.execute({ userId: 'user-1', locale: 'uk' });

      expect(sender.messages[0]!.subject).toBe('Скидання пароля');
      expect(sender.messages[0]!.text).toContain(
        `${WEB}/uk/reset-password?token=token-1`,
      );
    });

    it('still sends to an unverified user: there is no email-verified filter (AC-3, D-01-33)', async () => {
      const { sender, resets, useCase } = setup(null);

      await expect(
        useCase.execute({ userId: 'user-1', locale: 'en' }),
      ).resolves.toBe('sent');

      expect(resets.issued).toHaveLength(1);
      expect(sender.messages).toHaveLength(1);
    });

    it('lets a send error propagate as the same instance after the token was committed (AC-3)', async () => {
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

  describe('nothing to do (AC-3)', () => {
    it('skips an unknown user without a write or an email (AC-3)', async () => {
      const { log, resets, sender, useCase } = setup();

      await expect(
        useCase.execute({ userId: 'nobody', locale: 'en' }),
      ).resolves.toBe('skipped');

      expect(resets.issued).toEqual([]);
      expect(sender.messages).toEqual([]);
      expect(log).not.toContain('issue');
      expect(log).not.toContain('send');
    });

    it('skips an empty user id without any lookup (AC-3)', async () => {
      const { log, resets, sender, useCase } = setup();

      await expect(useCase.execute({ userId: '', locale: 'en' })).resolves.toBe(
        'skipped',
      );

      expect(log).not.toContain('findAccount');
      expect(resets.issued).toEqual([]);
      expect(sender.messages).toEqual([]);
    });
  });
});
