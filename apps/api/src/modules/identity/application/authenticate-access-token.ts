import type { Clock } from '../../../common/clock.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import { SessionExpiredError, SessionInvalidError } from '../domain/errors.js';
import { sessionState } from '../domain/session-lifetime.js';
import type { AccessTokenIssuer } from './access-token-issuer.js';
import type { SessionRepository } from './session-repository.js';

export interface AuthenticatedPrincipal {
  userId: string;
  sessionId: string;
}

export class AuthenticateAccessToken {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly tokens: AccessTokenIssuer,
    private readonly sessions: SessionRepository,
  ) {}

  async execute(token: string): Promise<AuthenticatedPrincipal> {
    const now = this.clock.now();
    const claims = await this.tokens.verify(token, now);
    if (!claims) throw new SessionInvalidError();

    const session = await this.unitOfWork.run((tx) =>
      this.sessions.findById(claims.sessionId, tx),
    );
    if (
      !session ||
      session.userId !== claims.userId ||
      session.generation !== claims.generation
    ) {
      throw new SessionInvalidError();
    }

    const state = sessionState(session, now);
    if (state === 'invalid') throw new SessionInvalidError();
    if (state === 'expired') throw new SessionExpiredError();

    return { userId: claims.userId, sessionId: claims.sessionId };
  }
}
