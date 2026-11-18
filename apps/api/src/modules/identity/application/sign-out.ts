import type { Clock } from '../../../common/clock.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import { sessionState } from '../domain/session-lifetime.js';
import type { RefreshTokenGenerator } from './refresh-token-generator.js';
import type { SessionRepository } from './session-repository.js';

export class SignOut {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly sessions: SessionRepository,
    private readonly refreshTokens: RefreshTokenGenerator,
  ) {}

  /** Revokes the session the refresh token belongs to; `null` when nothing changed (C2). */
  async execute({
    refreshToken,
  }: {
    refreshToken: string;
  }): Promise<{ userId: string } | null> {
    const now = this.clock.now();
    const currentHash = this.refreshTokens.hash(refreshToken);

    return this.unitOfWork.run(async (tx) => {
      const found = await this.sessions.findByRefreshTokenHash(currentHash, tx);
      if (!found || sessionState(found, now) !== 'active') return null;
      const revoked = await this.sessions.revoke(
        { sessionId: found.sessionId, currentHash, now },
        tx,
      );
      return revoked ? { userId: found.userId } : null;
    });
  }
}
