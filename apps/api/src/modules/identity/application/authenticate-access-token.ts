import type { Clock } from '../../../common/clock.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import { SessionInvalidError } from '../domain/errors.js';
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
    const claims = await this.tokens.verify(token, this.clock.now());
    if (!claims) throw new SessionInvalidError();

    const current = await this.unitOfWork.run((tx) =>
      this.sessions.isCurrent(claims, tx),
    );
    if (!current) throw new SessionInvalidError();

    return { userId: claims.userId, sessionId: claims.sessionId };
  }
}
