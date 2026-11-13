import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  FakeAccessTokenIssuer,
  FakeSessionRepository,
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { SessionInvalidError } from '../domain/errors.js';
import { AuthenticateAccessToken } from './authenticate-access-token.js';

function setup() {
  const log: CallLog = [];
  const clock = new FakeClock();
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

describe('AuthenticateAccessToken', () => {
  it('returns the principal of a token whose session is current (AC-3, AC-8)', async () => {
    const { tokens, sessions, clock, useCase } = setup();
    tokens.verifiedClaims = claims;
    sessions.current = true;

    await expect(useCase.execute('jwt')).resolves.toEqual({
      userId: 'user-1',
      sessionId: 'session-1',
    });
    expect(tokens.verified).toEqual([{ token: 'jwt', now: clock.now() }]);
    expect(sessions.checked).toEqual([claims]);
  });

  it('refuses a token the issuer rejects, without touching the database (AC-8)', async () => {
    const { tokens, sessions, log, useCase } = setup();
    tokens.verifiedClaims = null;

    await expect(useCase.execute('jwt')).rejects.toBeInstanceOf(
      SessionInvalidError,
    );
    expect(sessions.checked).toEqual([]);
    expect(log).not.toContain('isCurrent');
  });

  it('refuses a token whose session is revoked or superseded (AC-3)', async () => {
    const { tokens, sessions, useCase } = setup();
    tokens.verifiedClaims = claims;
    sessions.current = false;

    await expect(useCase.execute('jwt')).rejects.toBeInstanceOf(
      SessionInvalidError,
    );
    expect(sessions.checked).toEqual([claims]);
  });
});
