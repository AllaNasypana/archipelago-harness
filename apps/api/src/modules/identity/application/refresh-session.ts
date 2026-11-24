import type { Clock } from '../../../common/clock.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import { SessionExpiredError, SessionInvalidError } from '../domain/errors.js';
import { sessionState } from '../domain/session-lifetime.js';
import type { AccessTokenIssuer } from './access-token-issuer.js';
import type { RefreshTokenGenerator } from './refresh-token-generator.js';
import type {
  SessionRepository,
  SessionSnapshot,
} from './session-repository.js';
import type { SignInResult } from './sign-in.js';

export class RefreshSession {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly sessions: SessionRepository,
    private readonly tokens: AccessTokenIssuer,
    private readonly refreshTokens: RefreshTokenGenerator,
  ) {}

  /** Rotates the refresh token of a live session; the absolute deadline never moves (BR-003). */
  async execute({
    refreshToken,
  }: {
    refreshToken: string;
  }): Promise<SignInResult> {
    const now = this.clock.now();
    const currentHash = this.refreshTokens.hash(refreshToken);
    const next = this.refreshTokens.generate();

    const session = await this.unitOfWork.run(async (tx) => {
      const found = await this.sessions.findByRefreshTokenHash(currentHash, tx);
      if (!found) throw new SessionInvalidError();
      this.assertActive(found, now);
      const rotated = await this.sessions.rotate(
        { sessionId: found.sessionId, currentHash, nextHash: next.hash, now },
        tx,
      );
      if (!rotated) throw new SessionInvalidError();
      return found;
    });

    const access = await this.tokens.issue(
      {
        userId: session.userId,
        sessionId: session.sessionId,
        generation: session.generation,
      },
      now,
    );
    return {
      accessToken: access.token,
      accessTokenExpiresAt: access.expiresAt,
      refreshToken: next.token,
      sessionExpiresAt: session.absoluteExpiresAt,
    };
  }

  private assertActive(session: SessionSnapshot, now: Date): void {
    const state = sessionState(session, now);
    if (state === 'invalid') throw new SessionInvalidError();
    if (state === 'expired') throw new SessionExpiredError();
  }
}
