import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  FakeAccessTokenIssuer,
  FakeSessionRepository,
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { SessionExpiredError, SessionInvalidError } from '../domain/errors.js';
import { IDLE_LIFETIME_MS } from '../domain/session-lifetime.js';
import { AuthenticateAccessToken } from './authenticate-access-token.js';
import type { SessionSnapshot } from './session-repository.js';

const NOW = new Date('2026-03-10T12:00:00.000Z');
const DAY = 86_400_000;

function setup() {
  const log: CallLog = [];
  const clock = new FakeClock(NOW);
  const tokens = new FakeAccessTokenIssuer(log);
  const sessions = new FakeSessionRepository(log);
  const useCase = new AuthenticateAccessToken(
    new PassThroughUnitOfWork(log),
    clock,
    tokens,
    sessions,
  );
  return { log, clock, tokens, sessions, useCase };
}

const claims = { userId: 'user-1', sessionId: 'session-1', generation: 3 };
const active: SessionSnapshot = {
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

describe('AuthenticateAccessToken', () => {
  it('returns the principal of a token whose session is active, and writes nothing (AC-3, AC-4, C2)', async () => {
    const { tokens, sessions, log, clock, useCase } = setup();
    tokens.verifiedClaims = claims;
    sessions.snapshot = active;

    await expect(useCase.execute('jwt')).resolves.toEqual({
      userId: 'user-1',
      sessionId: 'session-1',
    });
    expect(tokens.verified).toEqual([{ token: 'jwt', now: clock.now() }]);
    expect(sessions.found).toEqual(['session-1']);
    expect(log).not.toContain('rotate');
  });

  it('refuses a token the issuer rejects, without touching the database (AC-5)', async () => {
    const { tokens, sessions, log, useCase } = setup();
    tokens.verifiedClaims = null;

    expect(await refuse(useCase.execute('jwt'))).toBeInstanceOf(
      SessionInvalidError,
    );
    expect(sessions.found).toEqual([]);
    expect(log).not.toContain('findById');
  });

  it.each([
    ['an unknown session', null],
    ['a session of another user', { ...active, userId: 'user-2' }],
    [
      'a claimed generation that differs from the row',
      { ...active, generation: 2 },
    ],
    ['a revoked session', { ...active, revoked: true }],
    ['a user generation that advanced', { ...active, userGeneration: 4 }],
  ])('refuses %s as SessionInvalidError (AC-5)', async (_name, snapshot) => {
    const { tokens, sessions, log, useCase } = setup();
    tokens.verifiedClaims = claims;
    sessions.snapshot = snapshot;

    expect(await refuse(useCase.execute('jwt'))).toBeInstanceOf(
      SessionInvalidError,
    );
    expect(log).not.toContain('rotate');
  });

  it('refuses a session past its absolute deadline as SessionExpiredError (AC-3)', async () => {
    const { tokens, sessions, log, useCase } = setup();
    tokens.verifiedClaims = claims;
    sessions.snapshot = { ...active, absoluteExpiresAt: NOW };

    expect(await refuse(useCase.execute('jwt'))).toBeInstanceOf(
      SessionExpiredError,
    );
    expect(log).not.toContain('rotate');
  });

  it('accepts a session 1 ms before its absolute deadline (AC-3, C4)', async () => {
    const { tokens, sessions, useCase } = setup();
    tokens.verifiedClaims = claims;
    sessions.snapshot = {
      ...active,
      absoluteExpiresAt: new Date(NOW.getTime() + 1),
    };

    await expect(useCase.execute('jwt')).resolves.toEqual({
      userId: 'user-1',
      sessionId: 'session-1',
    });
  });

  it('refuses a session idle for 7 days as SessionExpiredError and accepts it 1 ms earlier (AC-4, C4)', async () => {
    const { tokens, sessions, log, useCase } = setup();
    tokens.verifiedClaims = claims;
    sessions.snapshot = {
      ...active,
      lastActivityAt: new Date(NOW.getTime() - IDLE_LIFETIME_MS + 1),
    };
    await expect(useCase.execute('jwt')).resolves.toMatchObject({
      sessionId: 'session-1',
    });

    sessions.snapshot = {
      ...active,
      lastActivityAt: new Date(NOW.getTime() - IDLE_LIFETIME_MS),
    };
    expect(await refuse(useCase.execute('jwt'))).toBeInstanceOf(
      SessionExpiredError,
    );
    expect(log).not.toContain('rotate');
  });

  it('answers SessionInvalidError, not expired, for a revoked session past a limit (AC-5, C1, D-01-24)', async () => {
    const { tokens, sessions, useCase } = setup();
    tokens.verifiedClaims = claims;
    sessions.snapshot = { ...active, revoked: true, absoluteExpiresAt: NOW };

    expect(await refuse(useCase.execute('jwt'))).toBeInstanceOf(
      SessionInvalidError,
    );
  });
});
