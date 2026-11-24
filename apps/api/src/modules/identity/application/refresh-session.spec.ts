import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  FakeAccessTokenIssuer,
  FakeRefreshTokenGenerator,
  FakeSessionRepository,
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { SessionExpiredError, SessionInvalidError } from '../domain/errors.js';
import { IDLE_LIFETIME_MS } from '../domain/session-lifetime.js';
import type { SessionSnapshot } from './session-repository.js';
import { RefreshSession } from './refresh-session.js';

const NOW = new Date('2026-03-10T12:00:00.000Z');
const DAY = 86_400_000;

function setup() {
  const log: CallLog = [];
  const clock = new FakeClock(NOW);
  const sessions = new FakeSessionRepository(log);
  const tokens = new FakeAccessTokenIssuer(log);
  const refreshTokens = new FakeRefreshTokenGenerator();
  const useCase = new RefreshSession(
    new PassThroughUnitOfWork(log),
    clock,
    sessions,
    tokens,
    refreshTokens,
  );
  return { log, clock, sessions, tokens, refreshTokens, useCase };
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

async function refuse(attempt: Promise<unknown>): Promise<unknown> {
  return attempt.then(
    () => {
      throw new Error('expected a rejection');
    },
    (caught: unknown) => caught,
  );
}

describe('RefreshSession', () => {
  it('rotates the token, then issues the access token after commit (AC-1)', async () => {
    const { log, sessions, tokens, refreshTokens, useCase } = setup();
    sessions.snapshot = live;

    const result = await useCase.execute({ refreshToken: 'sent-token' });

    expect(refreshTokens.hashed).toContain('sent-token');
    expect(sessions.foundByHash).toEqual(['hash:sent-token']);
    expect(
      log.filter((name) =>
        [
          'uow.begin',
          'findByRefreshTokenHash',
          'rotate',
          'uow.commit',
          'issue',
        ].includes(name),
      ),
    ).toEqual([
      'uow.begin',
      'findByRefreshTokenHash',
      'rotate',
      'uow.commit',
      'issue',
    ]);
    expect(sessions.rotations).toEqual([
      {
        sessionId: 'session-1',
        currentHash: 'hash:sent-token',
        nextHash: 'refresh-hash',
        now: NOW,
      },
    ]);
    expect(tokens.issued).toEqual([
      {
        claims: { userId: 'user-1', sessionId: 'session-1', generation: 3 },
        now: NOW,
      },
    ]);
    expect(result).toEqual({
      accessToken: 'token-3',
      accessTokenExpiresAt: new Date(NOW.getTime() + 900_000),
      refreshToken: 'refresh-token',
      sessionExpiresAt: live.absoluteExpiresAt,
    });
  });

  it('refuses an unknown refresh token without rotating or issuing (AC-5)', async () => {
    const { log, sessions, useCase } = setup();
    sessions.snapshot = null;

    expect(await refuse(useCase.execute({ refreshToken: 'x' }))).toBeInstanceOf(
      SessionInvalidError,
    );
    expect(sessions.rotations).toEqual([]);
    expect(log).not.toContain('rotate');
    expect(log).not.toContain('issue');
  });

  it.each([
    [
      'absolute deadline',
      { absoluteExpiresAt: NOW, lastActivityAt: new Date(NOW.getTime() - DAY) },
    ],
    [
      'idle limit',
      {
        absoluteExpiresAt: new Date(NOW.getTime() + 20 * DAY),
        lastActivityAt: new Date(NOW.getTime() - IDLE_LIFETIME_MS),
      },
    ],
  ])(
    'answers SessionExpiredError at the %s without rotating or issuing (AC-3, AC-4)',
    async (_name, times) => {
      const { log, sessions, useCase } = setup();
      sessions.snapshot = { ...live, ...times };

      expect(
        await refuse(useCase.execute({ refreshToken: 'x' })),
      ).toBeInstanceOf(SessionExpiredError);
      expect(log).not.toContain('rotate');
      expect(log).not.toContain('issue');
    },
  );

  it('still refreshes 1 ms before the absolute deadline (AC-3, C4)', async () => {
    const { sessions, useCase } = setup();
    sessions.snapshot = {
      ...live,
      absoluteExpiresAt: new Date(NOW.getTime() + 1),
    };

    await expect(useCase.execute({ refreshToken: 'x' })).resolves.toMatchObject(
      { sessionExpiresAt: new Date(NOW.getTime() + 1) },
    );
  });

  it('still refreshes 1 ms before the idle limit (AC-4, C4)', async () => {
    const { sessions, useCase } = setup();
    sessions.snapshot = {
      ...live,
      lastActivityAt: new Date(NOW.getTime() - IDLE_LIFETIME_MS + 1),
    };

    await expect(useCase.execute({ refreshToken: 'x' })).resolves.toMatchObject(
      { refreshToken: 'refresh-token' },
    );
  });

  it.each([
    ['revoked', { revoked: true }],
    ['replaced by a newer generation', { userGeneration: 4 }],
    [
      'revoked and past the absolute deadline',
      { revoked: true, absoluteExpiresAt: NOW },
    ],
  ])(
    'answers SessionInvalidError for a session that is %s (AC-5)',
    async (_name, change) => {
      const { log, sessions, useCase } = setup();
      sessions.snapshot = { ...live, ...change };

      expect(
        await refuse(useCase.execute({ refreshToken: 'x' })),
      ).toBeInstanceOf(SessionInvalidError);
      expect(log).not.toContain('rotate');
      expect(log).not.toContain('issue');
    },
  );

  it('answers SessionInvalidError and issues nothing when the rotation lost the race (AC-2)', async () => {
    const { log, sessions, useCase } = setup();
    sessions.snapshot = live;
    sessions.rotateResult = false;

    expect(await refuse(useCase.execute({ refreshToken: 'x' }))).toBeInstanceOf(
      SessionInvalidError,
    );
    expect(log).not.toContain('issue');
  });

  it('rethrows a repository failure unchanged (AC-5, F5)', async () => {
    const { sessions, useCase } = setup();
    const failure = new Error('database down');
    sessions.failure = failure;

    expect(await refuse(useCase.execute({ refreshToken: 'x' }))).toBe(failure);
  });
});
