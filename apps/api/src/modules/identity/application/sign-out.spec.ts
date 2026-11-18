import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  FakeRefreshTokenGenerator,
  FakeSessionRepository,
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { IDLE_LIFETIME_MS } from '../domain/session-lifetime.js';
import type { SessionSnapshot } from './session-repository.js';
import { SignOut } from './sign-out.js';

const NOW = new Date('2026-03-10T12:00:00.000Z');
const DAY = 86_400_000;

function setup() {
  const log: CallLog = [];
  const clock = new FakeClock(NOW);
  const sessions = new FakeSessionRepository(log);
  const refreshTokens = new FakeRefreshTokenGenerator();
  const useCase = new SignOut(
    new PassThroughUnitOfWork(log),
    clock,
    sessions,
    refreshTokens,
  );
  return { log, clock, sessions, refreshTokens, useCase };
}

const live: SessionSnapshot = {
  sessionId: 'session-1',
  userId: 'user-1',
  generation: 3,
  userGeneration: 3,
  revoked: false,
  absoluteExpiresAt: new Date(NOW.getTime() + 20 * DAY),
  lastActivityAt: new Date(NOW.getTime() - DAY),
};

describe('SignOut', () => {
  it('hashes the token, looks the session up by hash and revokes it in one transaction (AC-1)', async () => {
    const { log, sessions, refreshTokens, useCase } = setup();
    sessions.snapshot = live;

    const result = await useCase.execute({ refreshToken: 'sent-token' });

    expect(result).toEqual({ userId: 'user-1' });
    expect(refreshTokens.hashed).toContain('sent-token');
    expect(sessions.foundByHash).toEqual(['hash:sent-token']);
    expect(sessions.revocations).toEqual([
      { sessionId: 'session-1', currentHash: 'hash:sent-token', now: NOW },
    ]);
    expect(log).toEqual([
      'uow.begin',
      'findByRefreshTokenHash',
      'revoke',
      'uow.commit',
    ]);
  });

  describe('changes nothing and returns null (AC-2)', () => {
    it.each([
      ['an unknown token', null],
      ['an already revoked session', { ...live, revoked: true }],
      [
        'a superseded session (generation bump)',
        { ...live, userGeneration: 4 },
      ],
    ])('for %s (AC-2)', async (_name, snapshot) => {
      const { sessions, useCase } = setup();
      sessions.snapshotByHash = snapshot;

      await expect(
        useCase.execute({ refreshToken: 'sent-token' }),
      ).resolves.toBeNull();
      expect(sessions.revocations).toEqual([]);
    });
  });

  describe('expiry limits (AC-3)', () => {
    const absolute = new Date(NOW.getTime() + 5 * DAY);
    const idleSince = new Date(NOW.getTime() - IDLE_LIFETIME_MS);

    it.each([
      ['at the absolute deadline', { ...live, absoluteExpiresAt: NOW }],
      [
        'at exactly 7 idle days',
        { ...live, absoluteExpiresAt: absolute, lastActivityAt: idleSince },
      ],
    ])('returns null without revoking %s (AC-3)', async (_name, snapshot) => {
      const { sessions, useCase } = setup();
      sessions.snapshot = snapshot;

      await expect(
        useCase.execute({ refreshToken: 'sent-token' }),
      ).resolves.toBeNull();
      expect(sessions.revocations).toEqual([]);
    });

    it.each([
      [
        '1 ms before the absolute deadline',
        { ...live, absoluteExpiresAt: new Date(NOW.getTime() + 1) },
      ],
      [
        '1 ms before 7 idle days',
        {
          ...live,
          absoluteExpiresAt: absolute,
          lastActivityAt: new Date(idleSince.getTime() + 1),
        },
      ],
    ])('revokes %s (AC-3)', async (_name, snapshot) => {
      const { sessions, useCase } = setup();
      sessions.snapshot = snapshot;

      await expect(
        useCase.execute({ refreshToken: 'sent-token' }),
      ).resolves.toEqual({ userId: 'user-1' });
      expect(sessions.revocations).toHaveLength(1);
    });
  });

  it('returns null without throwing when a concurrent request won the row (AC-5)', async () => {
    const { sessions, useCase } = setup();
    sessions.snapshot = live;
    sessions.revokeResult = false;

    await expect(
      useCase.execute({ refreshToken: 'sent-token' }),
    ).resolves.toBeNull();
    expect(sessions.revocations).toHaveLength(1);
  });
});
