import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Clock, SystemClock } from '../../common/clock.js';
import { UnitOfWork } from '../../common/unit-of-work.js';
import { DatabaseModule } from '../../infrastructure/database/database.module.js';
import { AccessTokenIssuer } from './application/access-token-issuer.js';
import { AccountRepository } from './application/account-repository.js';
import { AuthenticateAccessToken } from './application/authenticate-access-token.js';
import { PasswordHasher } from './application/password-hasher.js';
import { RefreshTokenGenerator } from './application/refresh-token-generator.js';
import { SessionRepository } from './application/session-repository.js';
import { SignIn } from './application/sign-in.js';
import { Argon2PasswordHasher } from './infrastructure/argon2-password-hasher.js';
import { CryptoRefreshTokenGenerator } from './infrastructure/crypto-refresh-token-generator.js';
import {
  IDENTITY_CONFIG,
  parseIdentityConfig,
  type IdentityConfig,
} from './infrastructure/identity-config.js';
import { JoseAccessTokenIssuer } from './infrastructure/jose-access-token-issuer.js';
import { PrismaAccountRepository } from './infrastructure/prisma-account-repository.js';
import { PrismaSessionRepository } from './infrastructure/prisma-session-repository.js';
import { AuthController } from './presentation/auth.controller.js';
import { SessionGuard } from './presentation/session.guard.js';

const IDENTITY_ENV = [
  'JWT_ACCESS_SECRET',
  'JWT_ACCESS_TTL_SECONDS',
  'PASSWORD_HASH_MEMORY_KIB',
  'PASSWORD_HASH_TIME_COST',
  'PASSWORD_HASH_PARALLELISM',
] as const;

/** Validates its configuration at startup; other modules use `SessionGuard` via `contracts/`. */
@Module({
  imports: [ConfigModule, DatabaseModule],
  controllers: [AuthController],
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
      provide: SignIn,
      inject: [
        UnitOfWork,
        Clock,
        AccountRepository,
        SessionRepository,
        PasswordHasher,
        AccessTokenIssuer,
        RefreshTokenGenerator,
      ],
      useFactory: (...deps: ConstructorParameters<typeof SignIn>) =>
        new SignIn(...deps),
    },
    {
      provide: AuthenticateAccessToken,
      inject: [UnitOfWork, Clock, AccessTokenIssuer, SessionRepository],
      useFactory: (
        ...deps: ConstructorParameters<typeof AuthenticateAccessToken>
      ) => new AuthenticateAccessToken(...deps),
    },
    SessionGuard,
  ],
  exports: [SessionGuard, AuthenticateAccessToken],
})
export class IdentityModule {}
