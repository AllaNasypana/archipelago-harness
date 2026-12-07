import type { Clock } from '../../../common/clock.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { normalizeEmail } from '../domain/email.js';
import {
  EmailAlreadyRegisteredError,
  GoogleSignInFailedError,
} from '../domain/errors.js';
import {
  creatableEmail,
  verifiedSubject,
  type GoogleIdTokenClaims,
} from '../domain/google-claims.js';
import { googleFullName } from '../domain/google-full-name.js';
import {
  newSessionTimes,
  type SessionTimes,
} from '../domain/session-lifetime.js';
import type { ThrottlePolicy } from '../domain/throttle-policy.js';
import { resolveTimeZone } from '../domain/time-zone.js';
import type { AccessTokenIssuer } from './access-token-issuer.js';
import type { RegistrationCredentials } from './account-registration.js';
import type { AccountRepository } from './account-repository.js';
import type { Reservation, AttemptThrottle } from './attempt-throttle.js';
import type { EmailVerificationRepository } from './email-verification-repository.js';
import type { ExternalIdentityRepository } from './external-identity-repository.js';
import type { GoogleIdentityProvider } from './google-identity-provider.js';
import type { RefreshTokenGenerator } from './refresh-token-generator.js';
import type { SessionRepository } from './session-repository.js';

/** Opaque: the throttle reservation, the verified `sub` and the claims between `begin` and `create`. */
export interface PendingGoogleSignIn {
  readonly reservation: Reservation;
  readonly subject: string;
  readonly claims: GoogleIdTokenClaims;
}

export interface SignedInAccount {
  userId: string;
  session: {
    sessionId: string;
    generation: number;
    refreshToken: string;
    times: SessionTimes;
  };
}

/** A newly created account, with the zone stored in `users.time_zone` for the weeks history. */
export type CreatedGoogleAccount = SignedInAccount & { timeZone: string };

/**
 * The identity steps of "Continue with Google". The workflow runs `signInKnown` / `link` / `create` inside
 * its Unit of Work (AGENTS.md §3.9); `begin` and `issueCredentials` run outside it.
 */
export class GoogleSignIn {
  constructor(
    private readonly clock: Clock,
    private readonly accounts: AccountRepository,
    private readonly identities: ExternalIdentityRepository,
    private readonly sessions: SessionRepository,
    private readonly verifications: EmailVerificationRepository,
    private readonly provider: GoogleIdentityProvider,
    private readonly tokens: AccessTokenIssuer,
    private readonly refreshTokens: RefreshTokenGenerator,
    private readonly throttle: AttemptThrottle,
    private readonly policy: ThrottlePolicy,
  ) {}

  /**
   * Reserves a failure for the client, then asks Google. A refused sign-in keeps the reservation
   * as the counted failure; any other error gives it back.
   */
  async begin({
    code,
    codeVerifier,
    nonce,
    clientKey,
  }: {
    code: string;
    codeVerifier: string;
    nonce: string;
    clientKey: string;
  }): Promise<PendingGoogleSignIn> {
    const reservation = await this.throttle.reserve(
      this.policy,
      { client: clientKey },
      this.clock.now(),
    );
    try {
      const claims = await this.provider.authenticate({ code, codeVerifier });
      return { reservation, subject: verifiedSubject(claims, nonce), claims };
    } catch (error) {
      if (!(error instanceof GoogleSignInFailedError)) {
        await this.throttle.release(reservation);
      }
      throw error;
    }
  }

  /** Signs in the account linked to the `sub`; email and name are never rewritten (GOOG-05). */
  async signInKnown(
    pending: PendingGoogleSignIn,
    now: Date,
    tx: TransactionContext,
  ): Promise<SignedInAccount | null> {
    const userId = await this.identities.findUserIdBySubject(
      'GOOGLE',
      pending.subject,
      tx,
    );
    if (userId === null) return null;
    const generation = await this.accounts.advanceSessionGenerationOf(
      userId,
      tx,
    );
    await this.sessions.revokeOpen(userId, now, tx);
    return this.startSession(pending, userId, generation, now, tx);
  }

  /**
   * Links the unknown `sub` to the account whose email matches the verified Google email (GOOG-04).
   * `null` when no account matches. The row lock and the two unique indexes arbitrate races.
   */
  async link(
    pending: PendingGoogleSignIn,
    now: Date,
    tx: TransactionContext,
  ): Promise<SignedInAccount | null> {
    const email = creatableEmail(pending.claims);
    const target = await this.accounts.lockLinkTarget(
      normalizeEmail(email),
      tx,
    );
    if (target === null) return null;
    const { userId } = target;
    await this.insertIdentity(pending, userId, email, now, tx);
    const generation = await this.accounts.applyGoogleLink(
      { userId, removePassword: target.emailVerifiedAt === null, now },
      tx,
    );
    await this.verifications.invalidateUnused(userId, now, tx);
    await this.sessions.revokeOpen(userId, now, tx);
    return this.startSession(pending, userId, generation, now, tx);
  }

  async create(
    pending: PendingGoogleSignIn,
    { timeZone, now }: { timeZone: unknown; now: Date },
    tx: TransactionContext,
  ): Promise<CreatedGoogleAccount> {
    const email = creatableEmail(pending.claims);
    const resolvedTimeZone = resolveTimeZone(timeZone);
    let userId: string;
    try {
      userId = await this.accounts.insertUser(
        {
          email,
          emailNormalized: normalizeEmail(email),
          fullName: googleFullName(pending.claims, email),
          passwordHash: null,
          emailVerifiedAt: now,
          termsAcceptedAt: now,
          verificationEmailRequestedAt: null,
          timeZone: resolvedTimeZone,
        },
        tx,
      );
    } catch (error) {
      if (error instanceof EmailAlreadyRegisteredError) {
        throw new GoogleSignInFailedError('account_exists');
      }
      throw error;
    }
    await this.insertIdentity(pending, userId, email, now, tx);
    return {
      ...(await this.startSession(pending, userId, 0, now, tx)),
      timeZone: resolvedTimeZone,
    };
  }

  async issueCredentials(
    { userId, session }: SignedInAccount,
    now: Date,
  ): Promise<RegistrationCredentials> {
    const access = await this.tokens.issue(
      { userId, sessionId: session.sessionId, generation: session.generation },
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
  abandon(pending: PendingGoogleSignIn): Promise<void> {
    return this.throttle.release(pending.reservation);
  }

  private insertIdentity(
    pending: PendingGoogleSignIn,
    userId: string,
    email: string,
    now: Date,
    tx: TransactionContext,
  ): Promise<void> {
    return this.identities.insert(
      {
        userId,
        provider: 'GOOGLE',
        subject: pending.subject,
        emailAtLink: email,
        linkedAt: now,
      },
      tx,
    );
  }

  /** The success gives back its own reservation; earlier failures stay counted (AC-5). */
  private async startSession(
    pending: PendingGoogleSignIn,
    userId: string,
    generation: number,
    now: Date,
    tx: TransactionContext,
  ): Promise<SignedInAccount> {
    const refresh = this.refreshTokens.generate();
    const times = newSessionTimes(now);
    const sessionId = await this.sessions.create(
      { userId, generation, refreshTokenHash: refresh.hash, ...times },
      tx,
    );
    await this.throttle.clearAfterSuccess(pending.reservation, tx);
    return {
      userId,
      session: { sessionId, generation, refreshToken: refresh.token, times },
    };
  }
}
