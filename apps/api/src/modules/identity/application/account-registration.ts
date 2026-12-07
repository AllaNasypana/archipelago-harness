import type { Clock } from '../../../common/clock.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { normalizeEmail } from '../domain/email.js';
import {
  newSessionTimes,
  type SessionTimes,
} from '../domain/session-lifetime.js';
import { resolveTimeZone } from '../domain/time-zone.js';
import type { ThrottlePolicy } from '../domain/throttle-policy.js';
import type { AccessTokenIssuer } from './access-token-issuer.js';
import type { AccountRepository } from './account-repository.js';
import type { AttemptThrottle, Reservation } from './attempt-throttle.js';
import type { PasswordHasher } from './password-hasher.js';
import type { RefreshTokenGenerator } from './refresh-token-generator.js';
import type { SessionRepository } from './session-repository.js';

export const USER_REGISTERED_EVENT = 'identity.user_registered';

/** Opaque: the throttle reservation and the password hash between `begin` and `create`. */
export interface PendingAccount {
  readonly reservation: Reservation;
  readonly passwordHash: string;
}

export interface RegistrationDetails {
  fullName: string;
  email: string;
  timeZone: unknown;
  termsAcceptedAt: Date;
}

export interface RegisteredAccount {
  userId: string;
  /** The resolved zone stored in `users.time_zone`, for the weeks history. */
  timeZone: string;
  session: {
    sessionId: string;
    refreshToken: string;
    times: SessionTimes;
  };
}

export interface RegistrationCredentials {
  accessToken: string;
  accessTokenExpiresAt: Date;
  refreshToken: string;
  sessionExpiresAt: Date;
}

/**
 * The identity steps of registration. The workflow runs `create` inside its Unit of Work together
 * with the other modules' writes (AGENTS.md §3.9); `begin` and `issueCredentials` run outside it.
 */
export class AccountRegistration {
  constructor(
    private readonly clock: Clock,
    private readonly accounts: AccountRepository,
    private readonly sessions: SessionRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: AccessTokenIssuer,
    private readonly refreshTokens: RefreshTokenGenerator,
    private readonly throttle: AttemptThrottle,
    private readonly policy: ThrottlePolicy,
  ) {}

  /** Reserves a failure for the client (C6), then hashes outside any transaction (api-patterns §1). */
  async begin({
    clientKey,
    password,
  }: {
    clientKey: string;
    password: string;
  }): Promise<PendingAccount> {
    const reservation = await this.throttle.reserve(
      this.policy,
      { client: clientKey },
      this.clock.now(),
    );
    try {
      return { reservation, passwordHash: await this.hasher.hash(password) };
    } catch (error) {
      await this.throttle.release(reservation);
      throw error;
    }
  }

  async create(
    pending: PendingAccount,
    details: RegistrationDetails,
    tx: TransactionContext,
  ): Promise<RegisteredAccount> {
    const timeZone = resolveTimeZone(details.timeZone);
    const userId = await this.accounts.insertUser(
      {
        email: details.email,
        emailNormalized: normalizeEmail(details.email),
        fullName: details.fullName,
        passwordHash: pending.passwordHash,
        emailVerifiedAt: null,
        timeZone,
        termsAcceptedAt: details.termsAcceptedAt,
        verificationEmailRequestedAt: details.termsAcceptedAt,
      },
      tx,
    );
    const refresh = this.refreshTokens.generate();
    const times = newSessionTimes(details.termsAcceptedAt);
    const sessionId = await this.sessions.create(
      { userId, generation: 0, refreshTokenHash: refresh.hash, ...times },
      tx,
    );
    await this.throttle.clearAfterSuccess(pending.reservation, tx);
    return {
      userId,
      timeZone,
      session: { sessionId, refreshToken: refresh.token, times },
    };
  }

  async issueCredentials(
    { userId, session }: Pick<RegisteredAccount, 'userId' | 'session'>,
    now: Date,
  ): Promise<RegistrationCredentials> {
    const access = await this.tokens.issue(
      { userId, sessionId: session.sessionId, generation: 0 },
      now,
    );
    return {
      accessToken: access.token,
      accessTokenExpiresAt: access.expiresAt,
      refreshToken: session.refreshToken,
      sessionExpiresAt: session.times.absoluteExpiresAt,
    };
  }

  /** Best effort: gives the reservation back after an unexpected failure. */
  abandon(pending: PendingAccount): Promise<void> {
    return this.throttle.release(pending.reservation);
  }
}
