import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Clock, SystemClock } from '../../common/clock.js';
import { UnitOfWork } from '../../common/unit-of-work.js';
import { EmailSender } from '../../common/email-sender.js';
import { Outbox } from '../../common/outbox.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { EmailModule } from '../../infrastructure/email/email.module.js';
import { OutboxModule } from '../../infrastructure/outbox/outbox.module.js';
import { AccessTokenIssuer } from './application/access-token-issuer.js';
import { AccountRegistration } from './application/account-registration.js';
import { ExternalIdentityRepository } from './application/external-identity-repository.js';
import { GoogleIdentityProvider } from './application/google-identity-provider.js';
import { GoogleSignIn } from './application/google-sign-in.js';
import { AccountRepository } from './application/account-repository.js';
import { AttemptCounterRepository } from './application/attempt-counter-repository.js';
import { AttemptThrottle } from './application/attempt-throttle.js';
import { EmailVerificationRepository } from './application/email-verification-repository.js';
import { EmailVerificationTokenGenerator } from './application/email-verification-token-generator.js';
import { IssuePasswordResetEmail } from './application/issue-password-reset-email.js';
import { PasswordResetRequestedHandler } from './application/password-reset-requested.handler.js';
import { PasswordResetTokenRepository } from './application/password-reset-token-repository.js';
import { ConfirmPasswordReset } from './application/confirm-password-reset.js';
import { RequestPasswordReset } from './application/request-password-reset.js';
import { IssueVerificationEmail } from './application/issue-verification-email.js';
import { RequestVerificationEmail } from './application/request-verification-email.js';
import { UserRegisteredHandler } from './application/user-registered.handler.js';
import { VerificationEmailRequestedHandler } from './application/verification-email-requested.handler.js';
import { VerifyEmail } from './application/verify-email.js';
import { GetAccount } from './application/get-account.js';
import { AuthenticateAccessToken } from './application/authenticate-access-token.js';
import { PasswordHasher } from './application/password-hasher.js';
import { RefreshTokenGenerator } from './application/refresh-token-generator.js';
import { RefreshSession } from './application/refresh-session.js';
import { SignOut } from './application/sign-out.js';
import { SessionRepository } from './application/session-repository.js';
import { SignIn } from './application/sign-in.js';
import { ThrottleKeyHasher } from './application/throttle-key-hasher.js';
import { Argon2PasswordHasher } from './infrastructure/argon2-password-hasher.js';
import { CryptoEmailVerificationTokenGenerator } from './infrastructure/crypto-email-verification-token-generator.js';
import { CryptoRefreshTokenGenerator } from './infrastructure/crypto-refresh-token-generator.js';
import {
  IDENTITY_CONFIG,
  parseIdentityConfig,
  type IdentityConfig,
} from './infrastructure/identity-config.js';
import { HmacThrottleKeyHasher } from './infrastructure/hmac-throttle-key-hasher.js';
import { JoseAccessTokenIssuer } from './infrastructure/jose-access-token-issuer.js';
import {
  GoogleOidcIdentityProvider,
  createGoogleJwks,
} from './infrastructure/google-oidc-identity-provider.js';
import { PrismaExternalIdentityRepository } from './infrastructure/prisma-external-identity-repository.js';
import { PrismaAccountRepository } from './infrastructure/prisma-account-repository.js';
import { PrismaAttemptCounterRepository } from './infrastructure/prisma-attempt-counter-repository.js';
import { PrismaEmailVerificationRepository } from './infrastructure/prisma-email-verification-repository.js';
import { PrismaPasswordResetTokenRepository } from './infrastructure/prisma-password-reset-token-repository.js';
import { PrismaSessionRepository } from './infrastructure/prisma-session-repository.js';
import { AccountController } from './presentation/account.controller.js';
import { AuthController } from './presentation/auth.controller.js';
import { SessionGuard } from './presentation/session.guard.js';

const IDENTITY_ENV = [
  'JWT_ACCESS_SECRET',
  'JWT_ACCESS_TTL_SECONDS',
  'PASSWORD_HASH_MEMORY_KIB',
  'PASSWORD_HASH_TIME_COST',
  'PASSWORD_HASH_PARALLELISM',
  'THROTTLE_KEY_SECRET',
  'WEB_BASE_URL',
  'SIGN_IN_ACCOUNT_FREE_FAILURES',
  'SIGN_IN_CLIENT_FREE_FAILURES',
  'SIGN_IN_BASE_WAIT_SECONDS',
  'SIGN_IN_MAX_WAIT_SECONDS',
  'SIGN_IN_COUNTER_EXPIRY_SECONDS',
  'REGISTRATION_CLIENT_FREE_FAILURES',
  'REGISTRATION_BASE_WAIT_SECONDS',
  'REGISTRATION_MAX_WAIT_SECONDS',
  'REGISTRATION_COUNTER_EXPIRY_SECONDS',
  'RESEND_ACCOUNT_FREE_FAILURES',
  'RESEND_CLIENT_FREE_FAILURES',
  'RESEND_BASE_WAIT_SECONDS',
  'RESEND_MAX_WAIT_SECONDS',
  'RESEND_COUNTER_EXPIRY_SECONDS',
  'RESET_ACCOUNT_FREE_FAILURES',
  'RESET_CLIENT_FREE_FAILURES',
  'RESET_BASE_WAIT_SECONDS',
  'RESET_MAX_WAIT_SECONDS',
  'RESET_COUNTER_EXPIRY_SECONDS',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'GOOGLE_REDIRECT_URI',
  'GOOGLE_SIGN_IN_CLIENT_FREE_FAILURES',
  'GOOGLE_SIGN_IN_BASE_WAIT_SECONDS',
  'GOOGLE_SIGN_IN_MAX_WAIT_SECONDS',
  'GOOGLE_SIGN_IN_COUNTER_EXPIRY_SECONDS',
] as const;

/** Validates its configuration at startup; other modules use `SessionGuard` via `contracts/`. */
@Module({
  imports: [ConfigModule, DatabaseModule, EmailModule, OutboxModule],
  controllers: [AuthController, AccountController],
  providers: [
    {
      provide: IDENTITY_CONFIG,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        parseIdentityConfig(
          Object.fromEntries(
            IDENTITY_ENV.map((key) => [key, config.get<string>(key)]),
          ),
        ),
    },
    {
      provide: PasswordHasher,
      inject: [IDENTITY_CONFIG],
      useFactory: ({ passwordHash }: IdentityConfig) =>
        Argon2PasswordHasher.create(passwordHash),
    },
    {
      provide: AccessTokenIssuer,
      inject: [IDENTITY_CONFIG],
      useFactory: (config: IdentityConfig) =>
        new JoseAccessTokenIssuer({
          secret: config.jwtAccessSecret,
          ttlSeconds: config.jwtAccessTtlSeconds,
        }),
    },
    { provide: RefreshTokenGenerator, useClass: CryptoRefreshTokenGenerator },
    { provide: AccountRepository, useClass: PrismaAccountRepository },
    { provide: SessionRepository, useClass: PrismaSessionRepository },
    { provide: Clock, useClass: SystemClock },
    {
      provide: ThrottleKeyHasher,
      inject: [IDENTITY_CONFIG],
      useFactory: ({ throttleKeySecret }: IdentityConfig) =>
        new HmacThrottleKeyHasher(throttleKeySecret),
    },
    {
      provide: AttemptCounterRepository,
      useClass: PrismaAttemptCounterRepository,
    },
    {
      provide: AttemptThrottle,
      inject: [UnitOfWork, AttemptCounterRepository, ThrottleKeyHasher],
      useFactory: (...deps: ConstructorParameters<typeof AttemptThrottle>) =>
        new AttemptThrottle(...deps),
    },
    {
      provide: SignIn,
      inject: [
        UnitOfWork,
        Clock,
        AccountRepository,
        SessionRepository,
        PasswordHasher,
        AccessTokenIssuer,
        RefreshTokenGenerator,
        AttemptThrottle,
        IDENTITY_CONFIG,
      ],
      useFactory: (
        unitOfWork: UnitOfWork,
        clock: Clock,
        accounts: AccountRepository,
        sessions: SessionRepository,
        hasher: PasswordHasher,
        tokens: AccessTokenIssuer,
        refreshTokens: RefreshTokenGenerator,
        throttle: AttemptThrottle,
        config: IdentityConfig,
      ) =>
        new SignIn(
          unitOfWork,
          clock,
          accounts,
          sessions,
          hasher,
          tokens,
          refreshTokens,
          throttle,
          config.signInThrottle,
        ),
    },
    {
      provide: AccountRegistration,
      inject: [
        Clock,
        AccountRepository,
        SessionRepository,
        PasswordHasher,
        AccessTokenIssuer,
        RefreshTokenGenerator,
        AttemptThrottle,
        IDENTITY_CONFIG,
      ],
      useFactory: (
        clock: Clock,
        accounts: AccountRepository,
        sessions: SessionRepository,
        hasher: PasswordHasher,
        tokens: AccessTokenIssuer,
        refreshTokens: RefreshTokenGenerator,
        throttle: AttemptThrottle,
        config: IdentityConfig,
      ) =>
        new AccountRegistration(
          clock,
          accounts,
          sessions,
          hasher,
          tokens,
          refreshTokens,
          throttle,
          config.registrationThrottle,
        ),
    },
    {
      provide: ExternalIdentityRepository,
      useClass: PrismaExternalIdentityRepository,
    },
    {
      provide: GoogleIdentityProvider,
      inject: [IDENTITY_CONFIG, Clock],
      useFactory: ({ google }: IdentityConfig, clock: Clock) =>
        new GoogleOidcIdentityProvider(
          google,
          clock,
          fetch,
          createGoogleJwks(),
        ),
    },
    {
      provide: GoogleSignIn,
      inject: [
        Clock,
        AccountRepository,
        ExternalIdentityRepository,
        SessionRepository,
        EmailVerificationRepository,
        GoogleIdentityProvider,
        AccessTokenIssuer,
        RefreshTokenGenerator,
        AttemptThrottle,
        IDENTITY_CONFIG,
      ],
      useFactory: (
        clock: Clock,
        accounts: AccountRepository,
        identities: ExternalIdentityRepository,
        sessions: SessionRepository,
        verifications: EmailVerificationRepository,
        provider: GoogleIdentityProvider,
        tokens: AccessTokenIssuer,
        refreshTokens: RefreshTokenGenerator,
        throttle: AttemptThrottle,
        config: IdentityConfig,
      ) =>
        new GoogleSignIn(
          clock,
          accounts,
          identities,
          sessions,
          verifications,
          provider,
          tokens,
          refreshTokens,
          throttle,
          config.googleSignInThrottle,
        ),
    },
    {
      provide: AuthenticateAccessToken,
      inject: [UnitOfWork, Clock, AccessTokenIssuer, SessionRepository],
      useFactory: (
        ...deps: ConstructorParameters<typeof AuthenticateAccessToken>
      ) => new AuthenticateAccessToken(...deps),
    },
    {
      provide: RefreshSession,
      inject: [
        UnitOfWork,
        Clock,
        SessionRepository,
        AccessTokenIssuer,
        RefreshTokenGenerator,
      ],
      useFactory: (...deps: ConstructorParameters<typeof RefreshSession>) =>
        new RefreshSession(...deps),
    },
    {
      provide: SignOut,
      inject: [UnitOfWork, Clock, SessionRepository, RefreshTokenGenerator],
      useFactory: (...deps: ConstructorParameters<typeof SignOut>) =>
        new SignOut(...deps),
    },
    {
      provide: GetAccount,
      inject: [UnitOfWork, AccountRepository],
      useFactory: (...deps: ConstructorParameters<typeof GetAccount>) =>
        new GetAccount(...deps),
    },
    {
      provide: EmailVerificationTokenGenerator,
      useClass: CryptoEmailVerificationTokenGenerator,
    },
    {
      provide: EmailVerificationRepository,
      useClass: PrismaEmailVerificationRepository,
    },
    {
      provide: IssueVerificationEmail,
      inject: [
        UnitOfWork,
        Clock,
        AccountRepository,
        EmailVerificationRepository,
        EmailVerificationTokenGenerator,
        EmailSender,
        IDENTITY_CONFIG,
      ],
      useFactory: (
        unitOfWork: UnitOfWork,
        clock: Clock,
        accounts: AccountRepository,
        verifications: EmailVerificationRepository,
        tokens: EmailVerificationTokenGenerator,
        sender: EmailSender,
        config: IdentityConfig,
      ) =>
        new IssueVerificationEmail(
          unitOfWork,
          clock,
          accounts,
          verifications,
          tokens,
          sender,
          config.webBaseUrl,
        ),
    },
    {
      provide: UserRegisteredHandler,
      inject: [IssueVerificationEmail],
      useFactory: (issue: IssueVerificationEmail) =>
        new UserRegisteredHandler(issue),
    },
    {
      provide: VerificationEmailRequestedHandler,
      inject: [IssueVerificationEmail],
      useFactory: (issue: IssueVerificationEmail) =>
        new VerificationEmailRequestedHandler(issue),
    },
    {
      provide: RequestVerificationEmail,
      inject: [
        UnitOfWork,
        Clock,
        AccountRepository,
        AttemptThrottle,
        Outbox,
        IDENTITY_CONFIG,
      ],
      useFactory: (
        unitOfWork: UnitOfWork,
        clock: Clock,
        accounts: AccountRepository,
        throttle: AttemptThrottle,
        outbox: Outbox,
        config: IdentityConfig,
      ) =>
        new RequestVerificationEmail(
          unitOfWork,
          clock,
          accounts,
          throttle,
          outbox,
          config.verificationResendThrottle,
        ),
    },
    {
      provide: VerifyEmail,
      inject: [
        UnitOfWork,
        Clock,
        EmailVerificationRepository,
        AccountRepository,
        EmailVerificationTokenGenerator,
      ],
      useFactory: (...deps: ConstructorParameters<typeof VerifyEmail>) =>
        new VerifyEmail(...deps),
    },
    {
      provide: PasswordResetTokenRepository,
      useClass: PrismaPasswordResetTokenRepository,
    },
    {
      provide: RequestPasswordReset,
      inject: [
        UnitOfWork,
        Clock,
        AccountRepository,
        AttemptThrottle,
        Outbox,
        IDENTITY_CONFIG,
      ],
      useFactory: (
        unitOfWork: UnitOfWork,
        clock: Clock,
        accounts: AccountRepository,
        throttle: AttemptThrottle,
        outbox: Outbox,
        config: IdentityConfig,
      ) =>
        new RequestPasswordReset(
          unitOfWork,
          clock,
          accounts,
          throttle,
          outbox,
          config.passwordResetThrottle,
        ),
    },
    {
      provide: ConfirmPasswordReset,
      inject: [
        UnitOfWork,
        Clock,
        PasswordResetTokenRepository,
        AccountRepository,
        SessionRepository,
        PasswordHasher,
        EmailVerificationTokenGenerator,
        AttemptThrottle,
        IDENTITY_CONFIG,
      ],
      useFactory: (
        unitOfWork: UnitOfWork,
        clock: Clock,
        resets: PasswordResetTokenRepository,
        accounts: AccountRepository,
        sessions: SessionRepository,
        hasher: PasswordHasher,
        tokens: EmailVerificationTokenGenerator,
        throttle: AttemptThrottle,
        config: IdentityConfig,
      ) =>
        new ConfirmPasswordReset(
          unitOfWork,
          clock,
          resets,
          accounts,
          sessions,
          hasher,
          tokens,
          throttle,
          config.signInThrottle,
        ),
    },
    {
      provide: IssuePasswordResetEmail,
      inject: [
        UnitOfWork,
        Clock,
        AccountRepository,
        PasswordResetTokenRepository,
        EmailVerificationTokenGenerator,
        EmailSender,
        IDENTITY_CONFIG,
      ],
      useFactory: (
        unitOfWork: UnitOfWork,
        clock: Clock,
        accounts: AccountRepository,
        resets: PasswordResetTokenRepository,
        tokens: EmailVerificationTokenGenerator,
        sender: EmailSender,
        config: IdentityConfig,
      ) =>
        new IssuePasswordResetEmail(
          unitOfWork,
          clock,
          accounts,
          resets,
          tokens,
          sender,
          config.webBaseUrl,
        ),
    },
    {
      provide: PasswordResetRequestedHandler,
      inject: [IssuePasswordResetEmail],
      useFactory: (issue: IssuePasswordResetEmail) =>
        new PasswordResetRequestedHandler(issue),
    },
    SessionGuard,
  ],
  exports: [
    SessionGuard,
    AuthenticateAccessToken,
    AccountRegistration,
    GoogleSignIn,
  ],
})
export class IdentityModule {}
