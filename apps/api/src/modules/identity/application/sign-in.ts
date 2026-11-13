import type { Clock } from '../../../common/clock.js';
import type { UnitOfWork } from '../../../common/unit-of-work.js';
import { normalizeEmail } from '../domain/email.js';
import { InvalidCredentialsError } from '../domain/errors.js';
import { newSessionTimes } from '../domain/session-lifetime.js';
import type { AccessTokenIssuer } from './access-token-issuer.js';
import type { AccountRepository } from './account-repository.js';
import type { PasswordHasher } from './password-hasher.js';
import type { RefreshTokenGenerator } from './refresh-token-generator.js';
import type { SessionRepository } from './session-repository.js';

export interface SignInCommand {
  email: string;
  password: string;
}

export interface SignInResult {
  accessToken: string;
  accessTokenExpiresAt: Date;
  refreshToken: string;
  sessionExpiresAt: Date;
}

export class SignIn {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly accounts: AccountRepository,
    private readonly sessions: SessionRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: AccessTokenIssuer,
    private readonly refreshTokens: RefreshTokenGenerator,
  ) {}

  async execute({ email, password }: SignInCommand): Promise<SignInResult> {
    const account = await this.unitOfWork.run((tx) =>
      this.accounts.findCredentials(normalizeEmail(email), tx),
    );

    // Exactly one verify on every path, against a dummy hash when there is nothing to check (BR-005).
    const verifiedHash = account?.passwordHash ?? null;
    const matches = await this.hasher.verify(
      verifiedHash ?? this.hasher.dummyHash,
      password,
    );
    if (!account || verifiedHash === null || !matches) {
      throw new InvalidCredentialsError();
    }

    const rehash = this.hasher.needsRehash(verifiedHash)
      ? await this.hasher.hash(password)
      : null;
    const now = this.clock.now();
    const refresh = this.refreshTokens.generate();
    const times = newSessionTimes(now);

    const { sessionId, generation } = await this.unitOfWork.run(async (tx) => {
      // The conditional update also guards the verify done outside this transaction (F11).
      const generation = await this.accounts.advanceSessionGeneration(
        { userId: account.userId, verifiedHash, rehash },
        tx,
      );
      if (generation === null) throw new InvalidCredentialsError();

      await this.sessions.revokeOpen(account.userId, now, tx);
      const sessionId = await this.sessions.create(
        {
          userId: account.userId,
          generation,
          refreshTokenHash: refresh.hash,
          ...times,
        },
        tx,
      );
      return { sessionId, generation };
    });

    const access = await this.tokens.issue(
      { userId: account.userId, sessionId, generation },
      now,
    );
    return {
      accessToken: access.token,
      accessTokenExpiresAt: access.expiresAt,
      refreshToken: refresh.token,
      sessionExpiresAt: times.absoluteExpiresAt,
    };
  }
}
